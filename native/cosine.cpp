#include <cmath>
extern "C" __declspec(dllexport) double distance_cpu(const float* x,const float* y,int n) {
    double dot=0, xx=0, yy=0;
    for(int i=0;i<n;++i) {
        double a=x[i], b=y[i];
        dot+=a*b; xx+=a*a; yy+=b*b;
    }
    return xx>0 && yy>0 ? 1-dot/std::sqrt(xx*yy) : NAN;
}
