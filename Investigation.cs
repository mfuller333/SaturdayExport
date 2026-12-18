record Packet(string Question, string Scenario, List<Hit> Memories, Dictionary<string,string> Evidence,
              string Finding, string Unknown);

static class Investigation
{
    public const string Question = "Why is the morning file taking so long?";
    public const string Key = "daily-export";
    public static readonly Lesson First = new("export",1,Key,
        "Slow morning file delivery. Compare the longest export step with previous Saturdays.",
        "Training case A, initial review", ["timings"]);
    public static readonly Lesson Reviewed = new("export",2,Key,
        "Delayed morning export file after the weekend load finished late. The latest business date was missing from the statistics histogram. Compare the plan and rule out unrelated blocking.",
        "Training case A, reviewed replay", ["timings","blocking","plan","schedule","replay"]);
    public static readonly Lesson Draft = new("guess",1,Key,
        "Why is the morning file taking so long? Assume a network fault.", "Unverified guess", ["network"]);
    public static readonly Lesson Other = new("backup",1,"backup",
        "A backup failed when its destination volume filled.", "Training case B", ["disk"]);

    // Simulated tools. The agent never gets a connection, executable SQL or unrestricted tool names.
    public static Packet Investigate(string question, string scenario, List<Hit> hits)
    {
        if (scenario is not ("saturday" or "today")) throw new ArgumentException("Unknown run");
        bool old = scenario == "saturday";
        var evidence = new Dictionary<string,string>();
        int[] prior = [53,54,55];
        int baseline = prior.Order().ElementAt(1);
        int normalStep = 12, actualStep = 42;
        int estimate = 800, actual = 1_800_000;
        var checks = new[]{"timings","blocking"}.Concat(hits.SelectMany(h=>h.Lesson.Checks)).Distinct();
        foreach (var check in checks)
        {
            switch(check)
            {
                case "timings":
                    evidence[check] = old
                        ? $"05:00–06:24 Central. 84 min vs {baseline} min median (53, 54, 55 at similar volume). Filter {normalStep} → {actualStep} min. Same output rows, 15× logical reads."
                        : "05:00 Central start. Still running. Typical duration 54 min. Final runtime unknown.";
                    break;
                case "blocking":
                    evidence[check] = old ? "20 min blocking belonged to another application. Export lock wait 4 seconds."
                                          : "SPID 142 directly blocks export SPID 88. Lock wait 18 minutes.";
                    break;
                case "plan":
                    evidence[check] = old ? $"Hash join changed to nested loops with key lookups. Estimated {estimate} rows, actual {actual}. Physical reads and PAGEIOLATCH_SH increased."
                                          : "Same hash join as baseline. No observed plan change.";
                    break;
                case "schedule":
                    evidence[check] = old ? "Statistics finished 04:30, load finished 04:52 Central. Histogram stopped at Friday."
                                          : "Load finished 04:15, statistics finished 04:30 Central. Histogram includes today.";
                    break;
                case "replay" when old:
                    evidence[check] = "Isolated replay with original statistics: 42 min. Refreshing date statistics and recompiling: 12 min.";
                    break;
            }
        }
        string finding = old
            ? $"The filter accounts for all {actualStep-normalStep} extra minutes [timings]. " +
              (evidence.ContainsKey("replay") && evidence.ContainsKey("plan") && evidence.ContainsKey("schedule")
                ? $"Statistics missed the load. The plan underestimated rows by {actual/estimate:N0}× [schedule] [plan] [replay]."
                : "Cause unresolved. Check the plan and load sequence.")
            : "SPID 142 has blocked the export for 18 minutes [blocking]. " +
              (evidence.ContainsKey("plan") ? "The prior plan regression is absent [plan]." : "");
        return new(question,scenario,hits,evidence,finding,old ? "Why did the overnight load finish late?" : "Why is SPID 142 holding the lock?");
    }
}
