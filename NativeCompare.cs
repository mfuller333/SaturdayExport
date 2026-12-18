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
        var match=(await memory.Recall(Investigation.Question,Investigation.Key)).First();
        var x=JsonSerializer.Deserialize<float[]>(await models.Embed(Investigation.Question))!;
        var y=JsonSerializer.Deserialize<float[]>(await models.Embed(match.Lesson.Finding))!;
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
