using Microsoft.Data.SqlClient;
using System.Text.Json;

record Lesson(string Id, int Revision, string QueryKey, string Finding, string Source, string[] Checks);
record Hit(Lesson Lesson, double Distance, double Score);

sealed class MemoryStore(SqlConnection db, LocalModels models)
{
    // Only the explicit review workflow calls this method. Drafts have no vector.
    public async Task Save(Lesson lesson, bool verified)
    {
        var json = JsonSerializer.Serialize(lesson);
        var vector = verified ? await models.Embed(lesson.Finding) : null;
        await using var cmd = db.CreateCommand();
        cmd.CommandText = """
            SET XACT_ABORT ON;
            BEGIN TRAN;
            IF EXISTS (SELECT 1 FROM dbo.Lesson WITH (UPDLOCK,HOLDLOCK)
                       WHERE Id=@id AND Revision=@rev AND
                       (Payload COLLATE Latin1_General_100_BIN2 <> @payload OR Verified<>@verified))
                THROW 50001, 'Use a new revision for changed evidence or review status.', 1;
            IF NOT EXISTS (SELECT 1 FROM dbo.Lesson WHERE Id=@id AND Revision=@rev)
                INSERT dbo.Lesson(Id,Revision,Payload,Verified,Encoder,Embedding)
                VALUES (@id,@rev,@payload,@verified,@encoder,CAST(@vector AS vector(1024)));
            COMMIT;
            """;
        cmd.Parameters.AddWithValue("@id", lesson.Id);
        cmd.Parameters.AddWithValue("@rev", lesson.Revision);
        cmd.Parameters.AddWithValue("@payload", json);
        cmd.Parameters.AddWithValue("@verified", verified);
        cmd.Parameters.AddWithValue("@encoder", LocalModels.Encoder);
        cmd.Parameters.Add("@vector", System.Data.SqlDbType.NVarChar, -1).Value = (object?)vector ?? DBNull.Value;
        await cmd.ExecuteNonQueryAsync();
    }

    // Read back the exact stored revision for the optional native comparison.
    public async Task<float[]> ReadVector(Lesson lesson)
    {
        await using var cmd = db.CreateCommand();
        cmd.CommandText = """
            SELECT CAST(Embedding AS varchar(max)) FROM dbo.Lesson
            WHERE Id=@id AND Revision=@rev AND Verified=1 AND Encoder=@encoder;
            """;
        cmd.Parameters.Add("@id", System.Data.SqlDbType.VarChar, 40).Value = lesson.Id;
        cmd.Parameters.Add("@rev", System.Data.SqlDbType.Int).Value = lesson.Revision;
        cmd.Parameters.Add("@encoder", System.Data.SqlDbType.VarChar, 100).Value = LocalModels.Encoder;
        if (await cmd.ExecuteScalarAsync() is not string json)
            throw new InvalidDataException("Verified vector unavailable.");
        return JsonSerializer.Deserialize<float[]>(json) ?? throw new InvalidDataException("Missing vector.");
    }

    public async Task<List<Hit>> Recall(string question, string queryKey) =>
        await RecallVector(await models.Embed(question), queryKey);

    public async Task<List<Hit>> RecallVector(string questionVector, string queryKey, int? throughRevision = null)
    {
        await using var cmd = db.CreateCommand();
        cmd.CommandText = """
            DECLARE @q vector(1024) = CAST(@query AS vector(1024));
            WITH approved AS (
                SELECT Payload, Embedding, Encoder,
                       ROW_NUMBER() OVER(PARTITION BY Id ORDER BY Revision DESC) AS rn
                FROM dbo.Lesson WHERE Verified=1 AND Revision<=@through
            )
            SELECT TOP (8) Payload, VECTOR_DISTANCE('cosine',Embedding,@q) AS Distance
            FROM approved WHERE rn=1 AND Encoder=@encoder
            ORDER BY Distance, Payload;
            """;
        cmd.Parameters.Add("@through", System.Data.SqlDbType.Int).Value = throughRevision ?? int.MaxValue;
        cmd.Parameters.AddWithValue("@query", questionVector);
        cmd.Parameters.AddWithValue("@encoder", LocalModels.Encoder);
        await using var rows = await cmd.ExecuteReaderAsync();
        var hits = new List<Hit>();
        while (await rows.ReadAsync())
        {
            var lesson = JsonSerializer.Deserialize<Lesson>(rows.GetString(0))!;
            double distance = Convert.ToDouble(rows[1]);
            // Vector similarity supplies candidates. The selected query narrows the scope.
            if (lesson.QueryKey != queryKey || distance > 0.65) continue;
            hits.Add(new(lesson, distance, 1 - distance));
        }
        return hits.Take(2).ToList();
    }

    public static async Task<SqlConnection> Open(bool init)
    {
        var settings = new SqlConnectionStringBuilder {
            DataSource = Environment.GetEnvironmentVariable("EXPORT_INSTANCE") switch { "SQLEXPRESS" => @".\SQLEXPRESS", "DEFAULT" => ".", _ => @".\SQL2025" }, IntegratedSecurity = true, InitialCatalog = "master",
            ApplicationName = "Saturday Export Lab", Encrypt = SqlConnectionEncryptOption.Optional
        };
        if (init)
        {
            await using var admin = new SqlConnection(settings.ConnectionString);
            await admin.OpenAsync();
            await using var create = admin.CreateCommand();
            create.CommandText = """
                IF CONVERT(int,SERVERPROPERTY('ProductMajorVersion')) < 17 THROW 50002,'Requires SQL Server 2025.',1;
                IF DB_ID('SaturdayExportLab') IS NULL EXEC(N'CREATE DATABASE SaturdayExportLab');
                """;
            await create.ExecuteNonQueryAsync();
        }
        settings.InitialCatalog = "SaturdayExportLab";
        var db = new SqlConnection(settings.ConnectionString);
        await db.OpenAsync();
        if (init)
        {
            await using var setup = db.CreateCommand();
            setup.CommandText = """
                IF DB_NAME() <> 'SaturdayExportLab' THROW 50003,'Wrong database.',1;
                IF OBJECT_ID('dbo.Lesson','U') IS NULL
                CREATE TABLE dbo.Lesson (
                    Id varchar(40) NOT NULL, Revision int NOT NULL,
                    Payload nvarchar(max) NOT NULL CHECK (ISJSON(Payload)=1),
                    Verified bit NOT NULL, Encoder varchar(100) NOT NULL,
                    Embedding vector(1024) NULL,
                    SavedUtc datetime2 NOT NULL DEFAULT SYSUTCDATETIME(),
                    PRIMARY KEY(Id, Revision)
                );
                """;
            await setup.ExecuteNonQueryAsync();
        }
        return db;
    }
}
