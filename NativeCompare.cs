using System.Runtime.InteropServices;
using System.Text.Json;

static class NativeCompare
{
    [DllImport("ExportCpu.dll", CallingConvention=CallingConvention.Cdecl)]
    static extern double distance_cpu(float[] a,float[] b,int n);
    [DllImport("ExportGpu.dll", CallingConvention=CallingConvention.Cdecl)]
    static extern int distance_gpu(float[] a,float[] b,int n,out double result);

    public static async Task Run(LocalModels models, MemoryStore memory, bool gpu)
    {
        var query=await models.Embed(Investigation.Question);
        var match=(await memory.RecallVector(query,Investigation.Key)).FirstOrDefault()
            ?? throw new InvalidDataException("No matching verified memory. Run review first.");
        var x=JsonSerializer.Deserialize<float[]>(query);
        var y=await memory.ReadVector(match.Lesson);
        if (x is not { Length: 1024 } || y.Length!=x.Length)
            throw new InvalidDataException("Expected two 1,024-element vectors.");
        Console.WriteLine($"Stored lesson {match.Lesson.Id} v{match.Lesson.Revision} | {y.Length} dimensions");
        void Compare(string engine,double value)
        {
            var delta=Math.Abs(value-match.Distance);
            Console.WriteLine($"{engine} {value:F8} | SQL {match.Distance:F8} | error {delta:E2}");
            if(!double.IsFinite(delta) || delta>1e-5) throw new Exception("Distance mismatch");
        }
        Compare("C++",distance_cpu(x,y,x.Length));
        if(gpu)
        {
            int status=distance_gpu(x,y,x.Length,out double value);
            if(status!=0) throw new Exception($"CUDA runtime error {status}");
            Compare("CUDA",value);
        }
    }
}
