-- Michael Fuller | Saturday Export | Reviewed operational memory
CREATE TABLE dbo.Lesson
(
    Id varchar(40) NOT NULL,
    Revision int NOT NULL,
    Payload nvarchar(max) NOT NULL CHECK (ISJSON(Payload)=1),
    Verified bit NOT NULL,
    Encoder varchar(100) NOT NULL,
    Embedding vector(1024) NULL,
    SavedUtc datetime2 NOT NULL DEFAULT SYSUTCDATETIME(),
    PRIMARY KEY(Id, Revision)
);
