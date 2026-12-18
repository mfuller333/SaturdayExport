// Michael Fuller | Saturday Export | Local diagnostics over standard input and output
using ModelContextProtocol.Server;
using System.ComponentModel;
using System.Text.Json;

static class Diagnostics
{
    public static async Task Run()
    {
        var builder = Host.CreateEmptyApplicationBuilder(new HostApplicationBuilderSettings());
        builder.Logging.ClearProviders();
        builder.Services.AddMcpServer().WithStdioServerTransport().WithTools<LabTools>();
        using var host = builder.Build();
        await host.RunAsync();
    }
}

[McpServerToolType]
public sealed class LabTools
{
    [McpServerTool(Name="active_requests", ReadOnly=true)]
    [Description("Sample up to 20 active requests in SaturdayExportLab. Times in milliseconds. No statement text.")]
    public static Task<string> Requests(CancellationToken token) => Read("""
        SELECT TOP (20) session_id, blocking_session_id, wait_time AS wait_ms,
               total_elapsed_time AS elapsed_ms, cpu_time AS cpu_ms, logical_reads, reads, writes
        FROM sys.dm_exec_requests
        WHERE database_id=DB_ID() AND session_id<>@@SPID AND session_id>50
        ORDER BY total_elapsed_time DESC
        """, token);

    [McpServerTool(Name="query_history", ReadOnly=true)]
    [Description("Query Store plan IDs and runtime summaries for the last day in SaturdayExportLab. No query text or XML.")]
    public static Task<string> History(CancellationToken token) => Read("""
        SELECT TOP (20) p.query_id, p.plan_id, r.last_execution_time, r.count_executions,
               r.avg_duration / 1000.0 AS average_ms, r.avg_logical_io_reads
        FROM sys.query_store_runtime_stats r
        JOIN sys.query_store_plan p ON p.plan_id=r.plan_id
        WHERE r.last_execution_time>=DATEADD(day,-1,SYSUTCDATETIME())
        ORDER BY r.last_execution_time DESC
        """, token);

    [McpServerTool(Name="session_sample", ReadOnly=true)]
    [Description("Collect a current sp_WhoIsActive sample in SaturdayExportLab, with numeric blocking and workload counters only.")]
    public static Task<string> Sessions(CancellationToken token) => Read("""
        IF OBJECT_ID('dbo.sp_WhoIsActive','P') IS NULL
            THROW 51031,'Install the optional procedure first.',1;
        EXEC dbo.sp_WhoIsActive @filter_type='database', @filter='SaturdayExportLab',
            @format_output=0, @get_outer_command=0, @get_plans=0,
            @output_column_list='[session_id][blocking_session_id][CPU][reads][writes][physical_reads]'
        """,token,true);

    [McpServerTool(Name="search_lessons", ReadOnly=true)]
    [Description("Search approved daily export memories by meaning using local embeddings. Send only a synthetic question.")]
    public static async Task<string> Lessons(string question,CancellationToken token)
    {
        if (string.IsNullOrWhiteSpace(question) || question.Length>500)
            return "Use a question between 1 and 500 characters.";
        token.ThrowIfCancellationRequested();
        await using var db=await MemoryStore.Open(false);
        var hits=await new MemoryStore(db,new LocalModels()).Recall(question, Investigation.Key);
        return JsonSerializer.Serialize(hits.Where(h=>h.Lesson.Id=="export" && h.Lesson.Revision is 1 or 2)
            .Select(h=>new { h.Lesson.Id, h.Lesson.Revision, h.Distance,
                Finding=(h.Lesson.Revision==2 ? Investigation.Reviewed : Investigation.First).Finding }));
    }

    static async Task<string> Read(string sql,CancellationToken token,bool numeric=false)
    {
        await using var db=await MemoryStore.Open(false);
        await using var command=db.CreateCommand();
        command.CommandText=sql;
        command.CommandTimeout=numeric ? 45 : 10;
        try
        {
            await using var reader=await command.ExecuteReaderAsync(token);
            var rows=new List<Dictionary<string,object?>>();
            while(rows.Count<20 && await reader.ReadAsync(token))
            {
                var row=new Dictionary<string,object?>();
                for(int i=0;i<reader.FieldCount;i++)
                {
                    var name=reader.GetName(i);
                    var value=reader.GetValue(i);
                    if(numeric && (name is not ("session_id" or "blocking_session_id" or "CPU" or "reads" or "writes" or "physical_reads")
                        || value is not (DBNull or int or short or long or decimal or byte))) continue;
                    row[name]=value is DBNull ? null : value;
                }
                rows.Add(row);
            }
            return JsonSerializer.Serialize(new { sampleUtc=DateTime.UtcNow, rows });
        }
        catch(Microsoft.Data.SqlClient.SqlException e) when(e.Number==51031)
        {
            return "Unavailable. Install dbo.sp_WhoIsActive in SaturdayExportLab first.";
        }
    }
}
