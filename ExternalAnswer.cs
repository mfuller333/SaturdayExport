using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;

static class ExternalAnswer
{
    public static async Task<string> ConfirmAndSend(string packet)
    {
        string Setting(string name) => Environment.GetEnvironmentVariable(name)
            ?? throw new InvalidOperationException($"Set {name} in the local terminal.");
        var endpoint = new Uri(Setting("EXPORT_CHAT_URL"));
        Validate(endpoint);
        var model = Setting("EXPORT_CHAT_MODEL");
        Console.WriteLine($"Destination: {endpoint}  Model: {model}");
        Console.WriteLine(LocalModels.Instructions);
        Console.WriteLine(packet);
        Console.Write("The question and evidence above will leave this machine. Type SEND to proceed: ");
        if (Console.ReadLine() != "SEND") return "Cancelled before sending.";
        using var http = new HttpClient(new HttpClientHandler { AllowAutoRedirect=false });
        return await Send(http,endpoint,model,Setting("EXPORT_CHAT_KEY"),packet);
    }

    static void Validate(Uri endpoint)
    {
        if (!endpoint.IsAbsoluteUri || endpoint.Scheme!="https" || endpoint.UserInfo!="" ||
            endpoint.Query!="" || endpoint.Fragment!="" || !endpoint.AbsolutePath.EndsWith("/chat/completions"))
            throw new ArgumentException("Use the HTTPS chat/completions URL without credentials, query or fragment.");
    }

    static async Task<string> Send(HttpClient http,Uri endpoint,string model,string key,string packet)
    {
        Validate(endpoint);
        using var request = new HttpRequestMessage(HttpMethod.Post,endpoint);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer",key);
        request.Content = JsonContent.Create(new {model, messages=new[] {
            new { role="system", content=LocalModels.Instructions },
            new { role="user",content=packet }
        }});
        using var response=await http.SendAsync(request);
        response.EnsureSuccessStatusCode();
        using var body=JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        return body.RootElement.GetProperty("choices")[0].GetProperty("message").GetProperty("content").GetString()
            ?? throw new InvalidDataException("Missing response.");
    }

    public static async Task Check()
    {
        using var client=new HttpClient(new Fixture());
        var url=new Uri("https://example.invalid/v1/chat/completions");
        if(await Send(client,url,"demo","fixture","sample")!="ok") throw new Exception("Response shape failed");
        try {Validate(new("http://example.invalid/v1/chat/completions"));throw new Exception("Accepted HTTP");}
        catch(ArgumentException){}
        Console.WriteLine("PASS external chat adapter with simulated transport, no outbound request");
    }

    sealed class Fixture : HttpMessageHandler
    {
        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request,CancellationToken token)
        {
            using var doc=JsonDocument.Parse(await request.Content!.ReadAsStringAsync(token));
            if(request.Method!=HttpMethod.Post || request.Headers.Authorization?.ToString()!="Bearer fixture" ||
                doc.RootElement.GetProperty("messages")[1].GetProperty("content").GetString()!="sample")
                throw new InvalidDataException("Unexpected chat request");
            return new HttpResponseMessage {Content=JsonContent.Create(new { choices=new[]{new {message=new {content="ok"}}} })};
        }
    }
}
