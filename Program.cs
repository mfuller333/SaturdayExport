using System.Text.Json;
if (args is ["mcp"]) { await Diagnostics.Run(); return; }
var models = new LocalModels();
if (args.Length == 0 || args[0]=="site") { await Site.Run(); return; }
var action=args[0];
if(action is not ("loop" or "init" or "review" or "check" or "packet" or "investigate" or "history" or "show" or "ask" or "preview" or "cpu" or "gpu" or "external")) throw new ArgumentException("Use site, init, review, loop, check, packet, investigate, history, show, preview, ask, external, cpu or gpu.");
await using var db = await MemoryStore.Open(action=="init");
var memory = new MemoryStore(db,models);
if(action=="history")
{
    Console.WriteLine(await memory.History());
    return;
}
if(action=="show")
{
    if(args.Length!=2 || !long.TryParse(args[1],out var id) || id<1)
        throw new ArgumentException("Use show followed by a positive run ID.");
    Console.WriteLine(await memory.ReadRun(id));
    return;
}
if(action=="loop")
{
    Console.WriteLine(JsonSerializer.Serialize(await LearningReplay.Read(memory,models)));
    return;
}
if(action is "gpu" or "cpu"){await NativeCompare.Run(models,memory,action=="gpu");return;}
if(action=="init")
{
    await memory.Save(Investigation.First,true);
    await memory.Save(Investigation.Other,true);
    await memory.Save(Investigation.Draft,false);
    Console.WriteLine("Lab ready. Run review to add the verified replay.");
    return;
}
if(action=="review")
{
    await memory.Save(Investigation.Reviewed,true);
    Console.WriteLine("Verified training lesson export v2 indexed.");
    return;
}
if(action=="check")
{
    await memory.CheckStorage();
    Disclosure.Check();
    await ExternalAnswer.Check();
    foreach(var q in new[]{Investigation.Question,"Why did the weekend extract finish late?"})
    {
        var hits=await memory.Recall(q,Investigation.Key);
        if(hits is not [{ Lesson.Id:"export", Lesson.Revision:2 }]) throw new Exception("Recall failed for "+q);
        var before=Investigation.Investigate(q,"saturday",hits);
        var after=Investigation.Investigate(q,"today",hits);
        if(!before.Evidence.ContainsKey("replay") || !after.Finding.Contains("142") || after.Evidence.ContainsKey("replay"))
            throw new Exception("Evidence crossed runs");
        Console.WriteLine($"PASS {q} → export v2, cosine distance {hits[0].Distance:F4}");
    }
    if((await memory.Recall(Investigation.Question,"unregistered")).Count!=0) throw new Exception("Scope mismatch");
    Console.WriteLine("PASS unrelated scope excluded");
    return;
}
string question=args.ElementAtOrDefault(2) ?? Investigation.Question;
if(action=="investigate" && (args.Length is <2 or >3 || args[1] is not ("saturday" or "today") ||
    string.IsNullOrWhiteSpace(question) || question.Length>400))
    throw new ArgumentException("Use investigate saturday|today and optionally a quoted synthetic question up to 400 characters.");
var packet=Investigation.Investigate(question,args.ElementAtOrDefault(1) ?? "saturday",await memory.Recall(question,Investigation.Key));
if(action=="investigate")
{
    var runId=await memory.Record(packet);
    Console.WriteLine(JsonSerializer.Serialize(new {RunId=runId,Packet=packet},new JsonSerializerOptions{WriteIndented=true}));
    return;
}
var json=JsonSerializer.Serialize(packet,new JsonSerializerOptions{WriteIndented=true});
if(action=="external"){Console.WriteLine(await ExternalAnswer.ConfirmAndSend(Disclosure.Preview(packet)));return;}
if(action=="preview"){ Console.WriteLine(JsonSerializer.Serialize(Integrations.Preview(packet),new JsonSerializerOptions{WriteIndented=true})); return; }
Console.WriteLine(action=="ask" ? await models.Answer(json) : json);
