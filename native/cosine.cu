#include <cuda_runtime.h>
#include <cmath>

// One block is sufficient for a teaching example with one pair of 1,024-element vectors.
__global__ void reduce(const float* x,const float* y,int n,double* out) {
    __shared__ double dot[256], xx[256], yy[256];
    int t=threadIdx.x;
    dot[t]=xx[t]=yy[t]=0;
    for(int i=t;i<n;i+=blockDim.x) {
        double a=x[i], b=y[i];
        dot[t]+=a*b; xx[t]+=a*a; yy[t]+=b*b;
    }
    __syncthreads();
    for(int s=128;s>0;s/=2) {
        if(t<s) {
            dot[t]+=dot[t+s]; xx[t]+=xx[t+s]; yy[t]+=yy[t+s];
        }
        __syncthreads();
    }
    if(t==0) *out=xx[0]>0 && yy[0]>0 ? 1-dot[0]/sqrt(xx[0]*yy[0]) : NAN;
}

struct Buffers {
    float *x=nullptr,*y=nullptr;
    double *out=nullptr;
    ~Buffers(){ if(x) cudaFree(x); if(y) cudaFree(y); if(out) cudaFree(out); }
};

extern "C" __declspec(dllexport) int distance_gpu(const float* x,const float* y,int n,double* result) {
    if(!x || !y || !result || n<=0) return cudaErrorInvalidValue;
    Buffers b;
    size_t bytes=sizeof(float)*n;
    #define CHECK(call) do { auto rc=(call); if(rc!=cudaSuccess) return rc; } while(0)
    CHECK(cudaMalloc(&b.x,bytes));
    CHECK(cudaMalloc(&b.y,bytes));
    CHECK(cudaMalloc(&b.out,sizeof(double)));
    CHECK(cudaMemcpy(b.x,x,bytes,cudaMemcpyHostToDevice));
    CHECK(cudaMemcpy(b.y,y,bytes,cudaMemcpyHostToDevice));
    reduce<<<1,256>>>(b.x,b.y,n,b.out);
    CHECK(cudaGetLastError());
    CHECK(cudaMemcpy(result,b.out,sizeof(double),cudaMemcpyDeviceToHost));
    return cudaSuccess;
}
