# Saturday Export

[Local test results](#local-test-results) · [Run the tests](#build-and-test-from-source) · [Report a problem or propose a lesson](https://github.com/mfuller333/SaturdayExport/issues/new/choose) · [Contributing](CONTRIBUTING.md) · [Agent guide](AGENTS.md)


[Play the interactive case](https://mfuller333.github.io/SaturdayExport/) · [Download for Windows x64](https://github.com/mfuller333/SaturdayExport/releases/latest/download/SaturdayExport-win-x64.zip) · [Releases and checksums](https://github.com/mfuller333/SaturdayExport/releases) · [Jira and PagerDuty](INTEGRATIONS.md)

![A morning desk with coffee and a laptop showing an export chart](morning.png)

The 5 a.m. export succeeded. It still cost us half an hour. Can a system learn how to investigate that delay without blaming the same cause every Saturday?

This C# lab turns reviewed troubleshooting notes into local embeddings, stores them in SQL Server 2025, and feeds a short evidence packet to an agent. It uses invented examples. No production access, ticket system or cloud account is required.

## Pick your Saturday

Just playing? [Open the browser demo](https://mfuller333.github.io/SaturdayExport/). No installation. To see what the agent remembers after a restart, use SQL Server 2025. The full lab stores 1,024-dimensional embeddings with reviewed lessons and saves each requested investigation separately.

### Use a GitHub VM for one investigation

Run the [SQL Server 2025 lab workflow](.github/workflows/sql-lab.yml) in a copy you control. On the default branch, open **Actions → SQL Server 2025 lab → Run workflow**. GitHub requires write access and Actions enabled. Review the workflow before running it. It accepts [Microsoft’s container license](https://aka.ms/useterms) for a disposable Developer instance and downloads the [Qwen3 embedding model](https://ollama.com/library/qwen3-embedding:0.6b) into local Ollama on the runner.

Open the job log to see the assertions. The job has a 15-minute timeout and uses no production credentials or paid inference API. [GitHub runner usage](https://docs.github.com/en/billing/concepts/product-billing/github-actions) may count against your allowance. The VM and its database disappear after the job. To keep the evidence, use the local option below.

### Keep the evidence on your own computer

Use a dedicated [SQL Server 2025 Developer Edition](https://www.microsoft.com/en-us/sql-server/sql-server-downloads) instance for free development and testing, the [.NET 10 SDK](https://dotnet.microsoft.com/download/dotnet/10.0) and [Ollama](https://ollama.com/download). Start Ollama locally. The lab sends embedding requests to 127.0.0.1 on port 11434. Use synthetic questions only. You do not need a chat model or a GPU.

Build from the current source for saved investigations. The previously released Windows 1.3.1 ZIP predates this feature. From an extracted source folder on Windows, use PowerShell with a local instance named SQL2025. Substitute DEFAULT or SQLEXPRESS if appropriate. The first setup requires permission to create the dedicated SaturdayExportLab database. Never use an unrelated database of that name.

~~~powershell
$env:EXPORT_INSTANCE = 'SQL2025'
ollama pull qwen3-embedding:0.6b
dotnet build SaturdayExport.csproj -c Release
$lab = 'bin/Release/net10.0/SaturdayExport.dll'
dotnet $lab init
dotnet $lab investigate saturday
dotnet $lab history
~~~

On a fresh database the first investigation uses revision 1. Review the [synthetic correction](Investigation.cs) before accepting it. Then run the same Saturday again, followed by Today. Replace 1 below with the first RunId you received.

~~~powershell
dotnet $lab review
dotnet $lab investigate saturday
dotnet $lab investigate today
dotnet $lab check
dotnet $lab history
dotnet $lab show 1
~~~

The second Saturday can use the new diagnostic checks. Today should still point to session 142. The original report keeps its original evidence. Running init again adds the history table to an existing lab without resetting reviewed revisions. If you already approved revision 2, use a fresh test instance to see revision 1 first.

Use `packet` to inspect a case without saving it. The recorded browser demo never writes. In the local site built from source, select live retrieval and explicitly choose to save a report. Saved reports include the question, evidence, selected revisions and scores. Keep the database private.

## Try it over coffee

**No installation required.** [Open the browser demo](https://mfuller333.github.io/SaturdayExport/) or [read the full walkthrough and evidence without JavaScript](https://mfuller333.github.io/SaturdayExport/walkthrough.html). The written page includes the runtime table, SQL search, 24 signed vector coordinates and all four recorded evidence packets. It also works in the Windows download. Live SQL searches and native comparisons are optional.

[Play the learning loop](https://mfuller333.github.io/SaturdayExport/#learning) in your browser or open **Start.cmd** in the Windows download. Select **Play learning loop** for a 60-second walkthrough. Select **Before & after** to jump straight to the comparison. Each stage has a pause button and an expandable evidence record.

| Stage | What to look for |
|---|---|
| Investigate | Revision 1 locates the 30-minute delay with run history and blocking checks. It cannot explain why the filter slowed down. |
| Discover | The load finished after statistics maintenance. The plan estimated 800 rows and processed 1.8 million. In a test copy the filter fell from 42 minutes to 12 after a statistics refresh and recompile. The two changes were tested together. |
| Review | A reviewed correction adds three diagnostic checks. The unverified network guess stays out of search. |
| Embed | Inspect 24 coordinates from the verified 1,024-dimensional vector. |
| Recall | A differently worded question finds revision 2. Look for the lesson ID, revision and measured cosine distance. |
| Challenge | Today’s histogram covers the load. SPID 142 is blocking SPID 88. The old replay is excluded. |
| Compare | Both columns use the same Saturday question and measurements. Only the approved knowledge changes. The investigation goes from two checks to five. |

The website replays a completed human review. It does not save visitor inputs or change model weights. In **Local SQL + embeddings** mode, [LearningReplay.cs](LearningReplay.cs) embeds two fixed questions, compares verified revisions in SQL and reads a sample of the stored vector. Run Setup.cmd and approve the included example first. A fresh search can produce a slightly different distance. A smaller distance means a closer text match, not a better diagnosis.

### Explore each case separately

1. [Open the demo](https://mfuller333.github.io/SaturdayExport/). Choose Saturday and pick a suspected cause.
2. Select **Investigate**. The browser plays through the case in 48 seconds and stops at the answer. Pause, resume, replay or skip to the answer anytime. Opening code or switching tabs pauses playback. Follow vector search, verified memory, simulated tools, reasoning and the final answer. Expand the code at each step. At the end, open **Inspect agent JSON** to see the exact question, memory, revision, evidence and uncertainty.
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
| GitHub Pages | Recorded learning loop, before/after comparison and two interactive cases | Browser |
| Download, recorded mode | Loopback website, recorded recall and C# evidence checks | Windows x64, extracted ZIP |
| Live retrieval | New embeddings and SQL cosine search for your wording | Local SQL Server 2025 and Ollama |
| Local answer | Local chat model interprets the packet | Optional chat model |
| External answer | Explicit CLI preview and approved HTTPS request | Compatible chat endpoint and key |
| Native comparison | C# calls C++ and optionally CUDA to compare scores | Live retrieval, optional compatible GPU |

All modes use simulated run data. Live means live retrieval against the training database. This is a focused teaching example. Free-text questions describe the selected export, and the same fixed evidence checks run for that scenario.

## Build your own lab

* [Visual Studio Community](https://visualstudio.microsoft.com/vs/community/) and the [.NET 10 SDK](https://dotnet.microsoft.com/en-us/download/dotnet/10.0) for C#. Community is free for individual developers. Review its terms for organizational use.
* [SQL Server 2025 Developer](https://www.microsoft.com/en-us/sql-server/sql-server-downloads) for a free local development and test instance. Choose the Developer download and name the local instance SQL2025 to use the sample defaults.
* [SQL Server Management Studio](https://aka.ms/ssms) and [Adam Machanic’s sp_WhoIsActive](https://github.com/amachanic/sp_whoisactive) for live queries. See the [procedure documentation](https://whoisactive.com/docs/).

### Watch a query while it runs

Install the official procedure in your disposable lab first. The sample does not install third-party procedures. In one SSMS window connected to SaturdayExportLab run the first batch. While the delay is active, run the second in another window on the same instance. Adjust the procedure database if needed.

~~~sql
-- Window 1
SELECT @@SPID AS DemoSession;
WAITFOR DELAY '00:00:30';

-- Window 2
EXEC SaturdayExportLab.dbo.sp_WhoIsActive
    @get_full_inner_text = 1,
    @find_block_leaders = 1;
~~~

Find DemoSession in session_id. Inspect sql_text, wait_info and blocking_session_id. A delay by itself does not imply lock contention. Visibility depends on your permissions. A live snapshot cannot reconstruct an earlier execution unless you saved evidence then. Do not paste real query text or session details into a public issue.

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

### Set up the Windows release for live SQL retrieval

[Download Ollama](https://ollama.com/download/windows) · [Embedding model](https://ollama.com/library/qwen3-embedding:0.6b) · [Optional chat model](https://ollama.com/library/qwen3:8b)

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

**5. Feed an agent.** The `packet` command writes JSON to standard output. It includes Question, Scenario, Memories, Evidence, Finding and Unknown. Pass that object to your own tool adapter, or see [LocalModels.cs](LocalModels.cs) for the local chat request. Retrieved text belongs in the data message. Keep policy and authorization in application code. The included [read-only MCP server](#local-diagnostics) exposes four tools for the local lab.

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

## Learning without retraining the language model

The lab learns by updating its case history. When a DBA verifies a finding, the lab saves the note, its revision and an embedding in SQL Server. A new question gets its own embedding. SQL compares it with stored vectors and returns a relevant lesson. The agent uses that lesson to choose checks, then tests it against the current run. Saturday’s stale statistics and today’s blocker show why the same memory can lead to different answers. The language model’s weights stay unchanged.

## C++ and CUDA

[Download the CUDA Toolkit](https://developer.nvidia.com/cuda-downloads) · [CUDA programming guide](https://docs.nvidia.com/cuda/cuda-programming-guide/) · [C++ example](native/cosine.cpp) · [CUDA example](native/cosine.cu)

Run these after setting up live retrieval. The main example works without a GPU.

```powershell
.\SaturdayExport.exe cpu
.\SaturdayExport.exe gpu
```

[NativeCompare.cs](NativeCompare.cs) reads the matched verified vector from SQL Server and uses P/Invoke to pass it and the same question vector SQL scored to [C++](native/cosine.cpp) and [CUDA](native/cosine.cu). Both compute 1 − dot(x,y) / (‖x‖ × ‖y‖). The GPU uses one 256-thread block with a shared-memory reduction. The check fails if absolute error against SQL exceeds 0.00001. This compares a single score for correctness. It does not accelerate SQL or control how Ollama runs inference.

The Windows ZIP includes the native sources and build script in native, plus the C# comparison and store code in examples. Run the gpu command after Setup.cmd to print the stored revision and compare the scores. CUDA computes cosine distance without changing any model weights.

The optional GPU binary targets the build machine's compute capability 8.9. For a different GPU, use the source, Visual Studio 2022 x64 C++ tools and a compatible CUDA Toolkit. Run `native\Build.cmd` on your machine to compile for its GPU or `native\Build.cmd cpu` for C++ alone. Copy the DLLs from bin/native beside the executable. The model server handles its own GPU selection.

## Local test results

I tested [v1.3.1](https://github.com/mfuller333/SaturdayExport/tree/v1.3.1) on Windows x64 using synthetic data. The most important check was whether the lab could **remember the right lesson and still change its diagnosis**. On Saturday, revision 2 expanded the investigation from two checks to five. In the Today case, the same lesson came back, but the evidence pointed to SPID 142 blocking SPID 88. The lab left Saturday’s replay out of today’s answer.

| Check | Result | What I verified |
|---|---|---|
| [Replay](Test-Replay.mjs) | 6 passed | All three predictions and five steps in each case, playback controls, review, recall and the blocking challenge. This test simulates the browser DOM. |
| Browser | Passed | Checked the charts and written walkthrough at 320, 390 and 1,280 pixels. With JavaScript off, all four evidence packets and the 24 displayed vector values matched the recording. |
| Build and download | Passed | Built the .NET 10 app and SQL Server 2025 DACPAC. Downloaded both release assets, verified SHA-256 checksums, extracted the ZIP and started the app. |
| Live vector search | Passed | Both the original and reworded questions retrieved verified lesson `export` revision 2. An unrelated scope returned no matches. |
| [MCP diagnostics](Test-Diagnostics.mjs) | 4 passed | Read active requests, Query Store history, a session sample and verified lessons. During a controlled delay, the DMV and `sp_WhoIsActive` returned the same session ID. |
| [Release checks](Test-Release.ps1) | Passed | Both cases returned local model answers. Invalid input returned HTTP 400 and a foreign origin returned 403. Ticket and paging payloads were previews only. |

For one 1,024-dimensional vector pair, SQL Server returned a cosine distance of **0.27422023**. C++ and CUDA each returned **0.27422025**. The absolute error before rounding was **2.37 × 10⁻⁸**, below the [0.00001 tolerance](NativeCompare.cs). This checks numeric agreement. It does not measure speed or diagnostic accuracy.

## Build and test from source

### 1. Replay the demo with Node.js alone

I used Node.js 24. Run these commands from a terminal with Git installed. The replay uses built-in modules and needs no database, model or GPU. Expect six `PASS` lines.

```powershell
git clone --branch v1.3.1 https://github.com/mfuller333/SaturdayExport.git
Set-Location SaturdayExport
node --check docs/site.js
node Test-Replay.mjs
```

For a visual check, [play the learning loop](https://mfuller333.github.io/SaturdayExport/#learning), pause it and open **Before & after**. Try **Today** and check the blocking direction. Then [open the written walkthrough](https://mfuller333.github.io/SaturdayExport/walkthrough.html) with JavaScript disabled and expand each **Inspect agent JSON** section.

### 2. Test the Windows package in recorded mode

Continue from the repository root in PowerShell 7 on Windows x64 with the .NET 10 SDK. The build may download dependencies. Close any running copy of the site to free port 5278. These tests use the recording.

```powershell
dotnet build -c Release
dotnet build database/SaturdayExportLab.sqlproj -c Release
.\Publish.ps1
.\Test-Release.ps1
```

`Publish.ps1` creates the ZIP and checksum under `bin` locally. The release test verifies the checksum, extracts a fresh copy, starts a temporary loopback site and checks the recording. To explore the source build yourself, run `dotnet run -c Release -- site` and stop it with Ctrl+C before further package tests.

### 3. Check live retrieval and diagnostics

Use an [isolated local SQL Server 2025 instance and embedding service](#install-the-optional-local-sql-backend). Reserve `SaturdayExportLab` for this sample. The commands below initialize the lab and explicitly approve the included synthetic correction. Set `EXPORT_INSTANCE` to `SQLEXPRESS` or `DEFAULT` instead if needed.

```powershell
$env:EXPORT_INSTANCE = 'SQL2025'
ollama pull qwen3-embedding:0.6b
dotnet run -c Release --no-build -- init
dotnet run -c Release --no-build -- review
dotnet run -c Release --no-build -- check
node Test-Diagnostics.mjs
.\Test-Release.ps1 -Live
```

Look for two matches to `export v2` and `PASS unrelated scope excluded`. The diagnostics test starts the built .NET server. If you see `spawn dotnet ENOENT`, check that `dotnet --version` works in that terminal. A missing optional procedure produces a `SKIP` for the session sample. See [local diagnostics](#local-diagnostics) for Query Store and procedure setup.

To repeat the session comparison, [start a short delay](#watch-a-query-while-it-runs) in a separate lab window. While it runs, execute the following with `sp_WhoIsActive` installed. The check looks for a shared session ID across both reads. A delay alone does not demonstrate blocking.

```powershell
$env:EXPORT_CHECK_WAIT = '1'
try { node Test-Diagnostics.mjs } finally { Remove-Item Env:EXPORT_CHECK_WAIT }
```

### 4. Add local answers and the native comparison

With the [C++ and CUDA prerequisites](#c-and-cuda), build the DLLs **before** repackaging. Run this in the same terminal as step 3.

```powershell
ollama pull qwen3:8b
.\native\Build.cmd
.\Publish.ps1
.\Test-Release.ps1 -Live -Native -Generate
```

For local answers alone, pull the chat model and run `.\Test-Release.ps1 -Live -Generate` against the step 2 ZIP. For native checks alone, skip the chat download and omit `-Generate`. The generation check requires a nonempty answer. Review the explanation against the evidence yourself.

### Refresh the recorded example

[Pages.ps1](Pages.ps1) rebuilds the static demo, the written walkthrough and example.json from [learning.json](learning.json). To refresh the recording, run `dotnet run -c Release -- loop` after the lab review. Inspect the output for the two synthetic revisions and the 24 sample coordinates before replacing learning.json with the JSON output. Run Pages.ps1 and node Test-Replay.mjs. Review every exported field before publishing.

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

## Local diagnostics

The Windows build includes a read-only MCP server. It runs on demand over standard input and output. No listener, service, task or stored credentials are required. Use an isolated SQL Server 2025 lab with synthetic data. The web replay never runs these tools.

1. Run Setup.cmd and approve the sample lesson. For a source build run `dotnet build -c Release`, then run `dotnet bin/Release/net10.0/SaturdayExport.dll init`, followed by `review` and `check` in place of `init`. Use the same local instance for every step.
2. In SSMS select SaturdayExportLab. Confirm Query Store is collecting with `SELECT actual_state_desc FROM sys.database_query_store_options;`. Run a few lab queries so there is history to read. Empty history can mean no eligible plans were captured.
3. For session collection, review the [official procedure](https://github.com/amachanic/sp_whoisactive/releases) and install it as dbo.sp_WhoIsActive in SaturdayExportLab. Setup does not download or replace this third-party code. The other tools work independently. Use a lab account with the required read permissions for the DMVs and Query Store, SELECT on dbo.Lesson and EXECUTE on the procedure. Server performance state permissions can expose other sessions. Keep this instance isolated.
4. In VS Code with Copilot, open the source folder and create `.vscode/mcp.json` using the example below. For an extracted Windows kit use the full path to SaturdayExport.exe as command and just ["mcp"] as args. Choose SQL2025, SQLEXPRESS or DEFAULT for EXPORT_INSTANCE. Review and start the server in the [MCP client](https://code.visualstudio.com/docs/copilot/customization/mcp-servers). Leave tool approval on.

```json
{
  "servers": {
    "export-lab": {
      "type": "stdio",
      "command": "dotnet",
      "args": ["${workspaceFolder}/bin/Release/net10.0/SaturdayExport.dll", "mcp"],
      "env": {"EXPORT_INSTANCE": "SQL2025"}
    }
  }
}
```

Ask “Which verified lesson matches the slow weekend extract? Check current requests, blocking and recent plans. Separate what you see now from the example.”

| Tool | Returned evidence |
| --- | --- |
| active_requests | Up to 20 current lab requests with SPIDs, blocker IDs, waits and reads |
| query_history | Up to 20 Query Store runtime rows from the last day with query and plan IDs |
| session_sample | One on-demand sp_WhoIsActive collection with up to 20 rows of numeric session counters. No background retention. |
| search_lessons | Scoped SQL vector matches for the verified export example with revision, score and canonical finding |

The [tool implementation](Diagnostics.cs) accepts no SQL, server names or file paths. The client can send results to its model. Use synthetic questions only. Inspect SQL text and XML locally in SSMS. Try the following while the other window runs a lab query.

```sql
USE SaturdayExportLab;
EXEC dbo.sp_WhoIsActive @get_plans=1, @get_full_inner_text=1, @find_block_leaders=1;
```

Match session_id to blocking_session_id at the same instant. Open query_plan when available. For actual row counts run a safe SELECT with Include Actual Execution Plan enabled. Saturday's diagram illustrates a 2,250-fold underestimate. Today's export instead waits on SPID 142. These are simulated teaching cases.

### External data cleanser

[Disclosure.cs](Disclosure.cs) rebuilds an outbound example from a fixed training question, the selected scenario, approved fixture revision and cosine distance. Raw user text, retrieved free text and arbitrary diagnostics stay out. Unexpected tools or revisions stop the request. This deliberately limited filter applies to the external CLI only. It is not a general-purpose secret scanner. The local chat path can see the local packet and MCP clients control their own model requests.

Run `node Test-Replay.mjs` to exercise the public guide and `node Test-Diagnostics.mjs` after building to exercise tool discovery and live lab reads. The latter reports a skip if the optional procedure is absent.
