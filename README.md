# Saturday Export

[Report a problem or propose a lesson](https://github.com/mfuller333/SaturdayExport/issues/new/choose) · [Contributing](CONTRIBUTING.md) · [Agent guide](AGENTS.md)


[Play the interactive case](https://mfuller333.github.io/SaturdayExport/) · [Download for Windows x64](https://github.com/mfuller333/SaturdayExport/releases/latest/download/SaturdayExport-win-x64.zip) · [Releases and checksums](https://github.com/mfuller333/SaturdayExport/releases) · [Jira and PagerDuty](INTEGRATIONS.md)

![A morning desk with coffee and a laptop showing an export chart](morning.png)

The 5 a.m. export succeeded. It still cost us half an hour. Can a system learn how to investigate that delay without blaming the same cause every Saturday?

This C# lab turns reviewed troubleshooting notes into local embeddings, stores them in SQL Server 2025, and feeds a short evidence packet to an agent. It uses invented examples. No production access, ticket system or cloud account is required.

## Try it over coffee

1. [Open the demo](https://mfuller333.github.io/SaturdayExport/). Choose Saturday and pick a suspected cause.
2. Compare the filter step with earlier runs. Expand **Inspect agent JSON** to see the exact question, memory, revision, evidence and uncertainty.
3. Select **Today**. Look at who is waiting on whom. Would you still update statistics?

| What changed | Saturday | Today |
|---|---|---|
| Outcome | 84 minutes vs a 54-minute median | Still running |
| Filter | 12 to 42 minutes, 15× logical reads | Final duration unknown |
| Statistics | Finished before the late load | Finished after the load |
| Plan | 800 estimated rows vs 1.8 million actual | Same hash join as baseline |
| Blocking | Another application waited 20 minutes. Export waited 4 seconds. | SPID 142 blocks export SPID 88 for 18 minutes |
| Open question | Why did the load finish late? | Why is 142 holding the lock? |

The replay is synthetic, including the test-copy result. The numerical distance in the demo was measured with local embeddings and SQL. No real transaction, model training or maintenance action takes place.

## Choose a mode

| Mode | What runs | Requirements |
|---|---|---|
| GitHub Pages | Two recorded packets and interactive hypotheses | Browser |
| Download, recorded mode | Loopback website, recorded recall and C# evidence checks | Windows x64, extracted ZIP |
| Live retrieval | New embeddings and SQL cosine search for your wording | Local SQL Server 2025 and Ollama |
| Local answer | Local chat model interprets the packet | Optional chat model |
| External answer | Explicit CLI preview and approved HTTPS request | Compatible chat endpoint and key |
| Native comparison | C# calls C++ and optionally CUDA to compare scores | Live retrieval, optional compatible GPU |

All modes use simulated run data. Live means live retrieval against the training database. This is a focused teaching example. Free-text questions describe the selected export, and the same fixed evidence checks run for that scenario.

## Download and run

1. Download the **SaturdayExport-win-x64.zip** release asset, separate from the GitHub source archive. Download its SHA-256 file too. Verify it in PowerShell before extracting.
2. Extract the whole folder to a writable directory. Keep the executable, image, scripts and JSON together.
3. Double-click **Start.cmd**. Open [the local site](http://127.0.0.1:5278/) if the browser does not launch. Press Ctrl+C in the console to stop. The .NET runtime is included. The build is unsigned.

```powershell
$zip = 'SaturdayExport-win-x64.zip'
if ((Get-FileHash $zip).Hash -ne (Get-Content "$zip.sha256").Split(' ')[0]) {
    throw 'Checksum mismatch'
}
Expand-Archive $zip -DestinationPath .\SaturdayExport
```

### Install the optional local SQL backend

Use an isolated Windows development machine. You need permission to create a database and tables. Use Windows authentication. The lab uses a local instance and optional transport encryption. Keep this configuration local. Reserve the name **SaturdayExportLab** for this sample. If another database already has that name, stop and use a separate instance.

1. Close the site and open **Setup.cmd**. If you need SQL, select 4 for the interactive SQL Server 2025 Express installer. Complete the local Basic install, then reopen Setup.cmd. [Manual SQL downloads](https://www.microsoft.com/en-us/sql-server/sql-server-downloads) are an alternative if WinGet is unavailable.
2. Select the SQL Server 2025 instance. Choose 1 for SQL2025, 2 for SQLEXPRESS, or 3 for the default instance. Setup offers to install Ollama if it is missing. Start [Ollama for Windows](https://ollama.com/download/windows), then reopen setup if prompted.
3. Approve the embedding model download. The lab creates SaturdayExportLab and dbo.Lesson, seeds the first revision and an unrelated example, and saves a draft without embedding it. Review the proposed correction. Accept it to add revision 2 and run the recall checks. Existing approved records are preserved.
4. Run **Start.cmd** again, select **Local SQL + embeddings** and try “Why did the weekend extract finish late?” The instance choice is stored as plain text in instance.txt. The CLI uses EXPORT_INSTANCE instead.
5. For generated answers run `ollama pull qwen3:8b`, then check **Local model answer**. The local model service listens on 127.0.0.1 port 11434. Model downloads are separate and can be large.

### Manual setup and CLI

Run from the extracted folder in PowerShell. Set EXPORT_INSTANCE in each new terminal if using SQLEXPRESS or DEFAULT. SQL2025 is the default choice. The review command explicitly accepts the included synthetic correction.

```powershell
$env:EXPORT_INSTANCE = 'SQLEXPRESS'
ollama pull qwen3-embedding:0.6b
.\SaturdayExport.exe init
.\SaturdayExport.exe packet saturday
.\SaturdayExport.exe review
.\SaturdayExport.exe check
.\SaturdayExport.exe packet saturday "Why did the weekend extract finish late?"
.\SaturdayExport.exe packet today
.\SaturdayExport.exe preview today
ollama pull qwen3:8b
.\SaturdayExport.exe ask today
```

## How the agent learns

```mermaid
flowchart LR
  A[Reviewed correction] --> B[Local embedding]
  B --> C[SQL vector store]
  D[Question] --> E[Local embedding]
  E --> F[Cosine search]
  C --> F
  F --> G[Versioned leads]
  G --> H[Allowed evidence checks]
  I[Selected run] --> H
  H --> J[Agent JSON]
  J --> K[Answer for human review]
  K -. new evidence .-> A
```

**1. Record a useful lesson.** In [Investigation.cs](Investigation.cs), the original review suggests comparing step timings. Its correction adds checks for the plan, load sequence and controlled replay. Compare the packet on a new install before and after review. The application adds a revision. It never changes the language model weights. Choosing a quiz answer does not approve a finding.

**2. Embed only a verified finding.** [MemoryStore.cs](MemoryStore.cs) calls the local embedding endpoint for verified text. A draft has a null embedding. Each SQL row stores the lesson ID, revision, JSON payload, review flag, encoder tag, timestamp and a native `vector(1024)`. IDs, provenance and check names remain structured. Conflicting writes to an existing revision are refused.

**3. Retrieve by meaning.** The same encoder turns a question into 1,024 numbers. SQL searches the latest verified revision per lesson using `VECTOR_DISTANCE('cosine', Embedding, @q)`. A smaller distance indicates a closer match. C# takes up to two of the first eight candidates that match the example query key and distance cutoff of 0.65. This illustrative cutoff needs calibration on your own evaluation set. The score is 1 minus distance, never a probability.

```sql
USE SaturdayExportLab;
SELECT Id, Revision, Verified, Encoder, SavedUtc,
       JSON_VALUE(Payload, '$.Source') AS Source,
       CASE WHEN Embedding IS NULL THEN 'No' ELSE 'Yes' END AS Embedded
FROM dbo.Lesson
ORDER BY Id, Revision;
```

**4. Check the evidence.** Timing and blocking checks always run. The selected lesson can suggest additional checks from a fixed C# switch. A remembered instruction cannot execute SQL. Today's case never receives Saturday's replay result. The deterministic summary is a teaching fixture with fixed cases. A model response is separately labeled and can be wrong.

**5. Feed an agent.** The `packet` command writes JSON to standard output. It includes Question, Scenario, Memories, Evidence, Finding and Unknown. Pass that object to your own tool adapter, or see [LocalModels.cs](LocalModels.cs) for the local chat request. Retrieved text belongs in the data message. Keep policy and authorization in application code. An MCP adapter could expose a read-only investigation tool with an authorized run ID and typed result. No MCP server ships in this project.

For real data, filter permissions before ranking, capture tool reads and coverage gaps, verify citations, and add a withdrawal process. This lab trusts the local operator. It has no multi-user isolation. Use only synthetic data.

## External model option

The **external** command uses a chat-completions compatible service. Keep the local database and embedding model. Only the response generator changes. Set a trusted full endpoint and model identifier in a private PowerShell 7 session. Confirm your data policy and provider charges first.

```powershell
$env:EXPORT_CHAT_URL = 'https://your-approved-host.example/v1/chat/completions'
$env:EXPORT_CHAT_MODEL = 'your-model-id'
$env:EXPORT_CHAT_KEY = Read-Host 'Temporary API key' -MaskInput
try {
    .\SaturdayExport.exe external today
} finally {
    Remove-Item Env:EXPORT_CHAT_KEY
}
```

The CLI shows the destination, instructions and exact packet. Only typing SEND transmits it. The key is passed in the authorization header. The endpoint must use HTTPS without redirects, URL credentials, query parameters or fragments. Use only a trusted computer. Environment variables are accessible to processes running under your account. No external key is needed by the website. [ExternalAnswer.cs](ExternalAnswer.cs) includes a simulated transport test.

## C++ and CUDA

Run these after setting up live retrieval. The main example works without a GPU.

```powershell
.\SaturdayExport.exe cpu
.\SaturdayExport.exe gpu
```

[NativeCompare.cs](NativeCompare.cs) uses P/Invoke to pass two local embeddings to [C++](native/cosine.cpp) and [CUDA](native/cosine.cu). Both compute 1 − dot(x,y) / (‖x‖ × ‖y‖). The GPU uses one 256-thread block with a shared-memory reduction. The check fails if absolute error against SQL exceeds 0.00001. This compares a single score for correctness. It does not accelerate SQL or control how Ollama runs inference.

The optional GPU binary targets the build machine's compute capability 8.9. For a different GPU, use the source, Visual Studio 2022 x64 C++ tools and a compatible CUDA Toolkit. Run `native\Build.cmd` on your machine to compile for its GPU or `native\Build.cmd cpu` for C++ alone. Copy the DLLs from bin/native beside the executable. The model server handles its own GPU selection.

## Build and test from source

Use the .NET 10 SDK and PowerShell 7 on Windows x64. No Python project or runtime is required.

```powershell
git clone https://github.com/mfuller333/SaturdayExport.git
Set-Location SaturdayExport
dotnet build -c Release
dotnet run -c Release -- site
# Stop the site before testing the archive.
# For live tests first configure local SQL and pull the embedding model.
dotnet run -c Release -- init
dotnet run -c Release -- review
dotnet run -c Release -- check
# Optional native build before publishing
.\native\Build.cmd
.\Publish.ps1
.\Test-Release.ps1
.\Test-Release.ps1 -Live -Native -Generate
```

Omit -Native without CUDA and -Generate without the chat model. The archive test extracts a fresh folder under bin and starts a temporary loopback site. The source check compares paraphrases and revisions and rejects an unrelated scope. [Pages.ps1](Pages.ps1) rebuilds the static demo using the training database. Review every exported field before publishing.

## Troubleshooting and limits

* **No database connection** — Check the SQL service and instance selection. Verify major version 17 or later. A fresh lab needs CREATE DATABASE permission. Do not point this project at company databases.
* **No match** — Check that review ran, the local model is available and the question concerns the export. A fresh draft stays unindexed. Rerunning init does not undo review.
* **Model error** — Run `ollama list`. Check the required tags and available memory. Use packet mode if chat is unavailable. Changing model or dimensions requires re-embedding the corpus and updating the schema and tests.
* **Site fails to start** — Close a previous copy on port 5278. Extract all files before running. Do not bypass local security policy for unsigned binaries.
* **Notifications** — [Jira and PagerDuty integration guide](INTEGRATIONS.md) walks through sample payloads, duplicate protection, ticket updates and recovery. There are no live sends.
* **Cleanup** — Stop the site and remove the extracted folder. The database, installed software and model files persist independently. Review the lab contents before removing only SaturdayExportLab with your normal SQL administration tools.


## SQL database project and DACPAC

The [SQL project](database/SaturdayExportLab.sqlproj) builds a schema-only package for SQL Server 2025. The [table definition](database/Lesson.sql) contains the 1,024-dimensional embedding and review metadata. Use the release DACPAC as an alternative to creating the schema in the app. It contains no user data, SQL Agent jobs or model weights.

Build it with the .NET SDK using the command below or get the file from [release assets](https://github.com/mfuller333/SaturdayExport/releases/latest).

~~~powershell
dotnet build database/SaturdayExportLab.sqlproj -c Release
~~~

In SQL Server Management Studio connect to a local development instance of SQL Server 2025. Under Databases, choose Deploy Data-tier Application and select SaturdayExportLab.dacpac. Use a new database named SaturdayExportLab. Review the deployment summary before accepting. Skip this step if you already initialized that database with the app. Then use Setup.cmd or the init and review commands to populate it.

## Issue intake and agent review

[Open an issue](https://github.com/mfuller333/SaturdayExport/issues/new/choose) for a bug, a proposed lesson or an enhancement. Follow [the contribution guide](CONTRIBUTING.md). Two read-only profiles cover [issue intake](.github/agents/issue-intake.agent.md) and [investigation review](.github/agents/investigation-reviewer.agent.md). They supply instructions for compatible tools. They do not automatically act on issues. Run node Test-Replay.mjs to exercise both recorded scenarios and all six answer choices.
