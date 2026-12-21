// Michael Fuller | Saturday Export | Compare two approved versions of one synthetic lesson.
using System.Text.Json;

record LearningReplay(Packet Before, Packet After, Packet Rephrased, Packet Challenge, float[] Preview)
{
    public const string FollowUp = "Why did the weekend extract finish late?";

    public static async Task<LearningReplay> Read(MemoryStore store, LocalModels models)
    {
        var original = await models.Embed(Investigation.Question);
        var alternate = await models.Embed(FollowUp);
        var first = await Match(original, Investigation.First);
        var reviewed = await Match(original, Investigation.Reviewed);
        var again = await Match(alternate, Investigation.Reviewed);
        var vector = await store.ReadVector(Investigation.Reviewed);
        if (vector.Length != 1024) throw new InvalidDataException("Unexpected dimensions.");
        return new(
            Investigation.Investigate(Investigation.Question, "saturday", [first]),
            Investigation.Investigate(Investigation.Question, "saturday", [reviewed]),
            Investigation.Investigate(FollowUp, "saturday", [again]),
            Investigation.Investigate(Investigation.Question, "today", [reviewed]),
            vector.Take(24).ToArray());

        async Task<Hit> Match(string query, Lesson expected)
        {
            var hits = await store.RecallVector(query, Investigation.Key, expected.Revision);
            var hit = hits.SingleOrDefault(h => h.Lesson.Id == expected.Id);
            if (hit is null || JsonSerializer.Serialize(hit.Lesson) != JsonSerializer.Serialize(expected) ||
                !double.IsFinite(hit.Distance))
                throw new InvalidDataException("Run setup and review the synthetic lesson before replaying it.");
            // Never export additional records from a customized lab.
            return hit with { Lesson = expected };
        }
    }
}
