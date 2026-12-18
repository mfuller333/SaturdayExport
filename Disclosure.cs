// Michael Fuller | Saturday Export | External disclosure boundary
using System.Text.Json;

static class Disclosure
{
    // This lab has two known synthetic cases. Never forward arbitrary diagnostic text.
    public static string Preview(Packet input)
    {
        List<Hit> safe = [];
        foreach (var hit in input.Memories)
        {
            var known = hit.Lesson.Revision switch
            {
                1 => Investigation.First,
                2 => Investigation.Reviewed,
                _ => throw new InvalidDataException("Unknown lesson revision")
            };
            if (hit.Lesson.Id != known.Id || hit.Lesson.QueryKey != known.QueryKey ||
                !hit.Lesson.Checks.SequenceEqual(known.Checks) || safe.Count != 0 ||
                !double.IsFinite(hit.Distance) || hit.Distance is < 0 or > 0.65)
                throw new InvalidDataException("Unexpected lesson or score");
            safe.Add(new(known, hit.Distance, 1 - hit.Distance));
        }
        var clean = Investigation.Investigate(Investigation.Question, input.Scenario, safe);
        if (!input.Evidence.Keys.ToHashSet().SetEquals(clean.Evidence.Keys))
            throw new InvalidDataException("Unexpected tool selection");
        return JsonSerializer.Serialize(clean, new JsonSerializerOptions { WriteIndented = true });
    }

    public static void Check()
    {
        const string secret = "sensitive-fixture";
        foreach (string scenario in new[]{"today","saturday"})
        {
            var lesson = Investigation.Reviewed with { Finding = secret, Source = secret };
            var input = Investigation.Investigate(secret, scenario, [new(lesson, .25, .75)]);
            input.Evidence["blocking"] = secret;
            var output = Preview(input with { Finding=secret, Unknown=secret });
            if (output.Contains(secret) || !output.Contains(scenario=="today" ? "142" : "1800000"))
                throw new InvalidDataException("Disclosure test failed");
            input.Evidence["unknown"] = secret;
            try { Preview(input); throw new Exception("Unexpected tool accepted"); }
            catch (InvalidDataException) { }
        }
        Console.WriteLine("PASS external projection and unknown tool rejection");
    }
}
