-- Preserve the evidence as the investigator saw it at this point in time.
CREATE TABLE dbo.InvestigationLog
(
    RunId bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
    SavedUtc datetime2 NOT NULL DEFAULT SYSUTCDATETIME(),
    Scenario varchar(12) NOT NULL CHECK (Scenario IN ('saturday','today')),
    Encoder varchar(100) NOT NULL,
    PacketJson nvarchar(max) NOT NULL CHECK (ISJSON(PacketJson)=1)
);
