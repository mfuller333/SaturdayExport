using System.Diagnostics;
using System.Text.Json;

static class Site
{
    public static async Task Run()
    {
        const string url="http://127.0.0.1:5278";
        var builder=WebApplication.CreateBuilder(new WebApplicationOptions {
            Args=[], ContentRootPath=AppContext.BaseDirectory
        });
        builder.Logging.ClearProviders();
        builder.WebHost.UseUrls(url);
        var app=builder.Build();
        app.Use(async (ctx,next)=>{
            if(ctx.Request.Host.Value!="127.0.0.1:5278" ||
               (ctx.Request.Headers.TryGetValue("Origin",out var origin) && origin!=url) ||
               ctx.Request.Headers["Sec-Fetch-Site"]=="cross-site")
            {ctx.Response.StatusCode=403;return;}
            ctx.Response.Headers.CacheControl="no-store";
            ctx.Response.Headers.ContentSecurityPolicy="default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'";
            await next(ctx);
        });
        app.MapGet("/",()=>Results.File(Path.Combine(AppContext.BaseDirectory,"index.html"),"text/html"));
        app.MapGet("/walkthrough.html",()=>Results.File(Path.Combine(AppContext.BaseDirectory,"walkthrough.html"),"text/html"));
        app.MapGet("/morning.png",()=>Results.File(Path.Combine(AppContext.BaseDirectory,"morning.png"),"image/png"));
        app.MapGet("/site.js",()=>Results.File(Path.Combine(AppContext.BaseDirectory,"site.js"),"text/javascript"));
        var gate=new SemaphoreSlim(1,1);
        app.MapGet("/learning.json",()=>Results.File(Path.Combine(AppContext.BaseDirectory,"learning.json"),"application/json"));
        app.MapPost("/learning",async ()=>{
            if(!await gate.WaitAsync(0)) return Results.StatusCode(429);
            try
            {
                var models=new LocalModels();
                await using var db=await MemoryStore.Open(false);
                var replay=await LearningReplay.Read(new MemoryStore(db,models),models);
                return Results.Json(replay,new JsonSerializerOptions());
            }
            catch(Exception ex)
            {
                Console.Error.WriteLine(ex.GetType().Name);
                return Results.Problem("Check setup and the approved example revisions.",statusCode:503);
            }
            finally { gate.Release(); }
        });
        app.MapPost("/investigate",async (Request req)=>{
            if(req.Run is not ("saturday" or "today") || string.IsNullOrWhiteSpace(req.Question)
                || req.Question.Length>400 || (!req.Live && (req.Generate || req.Save || req.Question!=Investigation.Question)))
                return Results.BadRequest();
            if(!await gate.WaitAsync(0)) return Results.StatusCode(429);
            try
            {
                var models=new LocalModels();
                Packet packet;
                long? runId=null;
                if(req.Live)
                {
                    await using var db=await MemoryStore.Open(false);
                    var memory=new MemoryStore(db,models);
                    var hits=await memory.Recall(req.Question,Investigation.Key);
                    packet=Investigation.Investigate(req.Question,req.Run,hits);
                    if(req.Save) runId=await memory.Record(packet);
                }
                else
                {
                    var hits=JsonSerializer.Deserialize<List<Hit>>(await File.ReadAllTextAsync(
                        Path.Combine(AppContext.BaseDirectory,"example.json")))!;
                    packet=Investigation.Investigate(req.Question,req.Run,hits);
                }
                var answer=req.Generate ? await models.Answer(JsonSerializer.Serialize(packet)) : null;
                return Results.Json(new {packet,answer,runId},new JsonSerializerOptions());
            }
            catch(Exception ex)
            {
                Console.Error.WriteLine(ex.GetType().Name);
                return Results.Problem("Check local setup, model availability and database access.",statusCode:503);
            }
            finally { gate.Release(); }
        });
        await app.StartAsync();
        Console.WriteLine($"Open {url} in your browser. Press Ctrl+C to stop.");
        if(Environment.GetEnvironmentVariable("EXPORT_NO_BROWSER")!="1")
            try {Process.Start(new ProcessStartInfo(url){UseShellExecute=true});}
            catch {Console.WriteLine("Open the address above manually.");}
        await app.WaitForShutdownAsync();
    }
    record Request(string Run,string Question,bool Live,bool Generate,bool Save=false);
}

