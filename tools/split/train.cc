// CRF over the splitter's choices: train FILES... ; weights hashed to 2^B slots
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <cmath>
#include <vector>
#include <string>
#include <thread>
#include <algorithm>
#include <random>
using namespace std;typedef uint32_t u;
static int B=18;static u MASK;static vector<float> W,G2;static float L1=0,LR=0.1f;
static inline u mix(u a,u b){u h=a*0x9E3779B1u^(b+0x7F4A7C15u+(a<<6)+(a>>2));h^=h>>16;h*=0x85EBCA6Bu;h^=h>>13;return h;}
struct S{u n,m;const u*p;};
struct Ed{int a,b,ok,nf;const u*o,*i,*f;};
static void parse(const S&s,vector<Ed>&E){E.clear();const u*p=s.p;for(u k=0;k<s.m;k++){u h=*p++;Ed e;e.a=h&255;e.b=(h>>8)&255;e.ok=(h>>16)&1;e.nf=h>>20;e.o=p;p+=2;e.i=p;p+=2;e.f=p;p+=e.nf;E.push_back(e);}}
static inline float lse(float a,float b){if(a<b)swap(a,b);float d=a-b;return d>16?a:a+log1pf(expf(-d));}
struct Wk{vector<Ed>E;vector<vector<int>>en,st;vector<float>s,al,be,an,bn;vector<float>pw;vector<u>off;};
static inline float bi(const Ed&l,const Ed&r){return W[mix(l.o[0],r.i[0])&MASK]+W[mix(l.o[0],r.i[1])&MASK]+W[mix(l.o[1],r.i[0])&MASK]+W[mix(l.o[1],r.i[1])&MASK];}
static inline void upd(u ix,float g){float &w=W[ix],&q=G2[ix];q+=g*g;float r=LR/sqrtf(q+1.f);w+=r*g;}
static float cost=0; 
static double step(const S&s,Wk&K,bool learn){parse(s,K.E);auto&E=K.E;int n=s.n,m=E.size();K.en.assign(n+1,{});K.st.assign(n+1,{});for(int k=0;k<m;k++){K.st[E[k].a].push_back(k);K.en[E[k].b].push_back(k);}
 K.s.assign(m,0);for(int k=0;k<m;k++){float x=0;for(int j=0;j<E[k].nf;j++)x+=W[E[k].f[j]&MASK];if(cost&&!E[k].ok)x+=cost;K.s[k]=x;}
 const float NI=-1e30f;K.al.assign(m,NI);K.be.assign(m,NI);K.an.assign(m,NI);K.bn.assign(m,NI);
 // pair weights
 vector<u>&of=K.off;of.assign(n+1,0);u t=0;for(int p=1;p<n;p++){of[p]=t;t+=K.en[p].size()*K.st[p].size();}K.pw.resize(t);
 for(int p=1;p<n;p++){u q=of[p];for(int a:K.en[p])for(int b:K.st[p])K.pw[q++]=bi(E[a],E[b]);}
 auto lsum=[&](vector<float>&v){float M=NI;for(float x:v)M=max(M,x);if(M<=NI/2)return NI;double z=0;for(float x:v)if(x>M-20)z+=exp(x-M);return M+(float)log(z);};vector<float>v,v2;
 for(int k:K.st[0]){K.al[k]=K.s[k];if(E[k].ok)K.an[k]=K.s[k];}
 for(int p=1;p<n;p++){int nb=K.st[p].size();for(int j=0;j<nb;j++){int k=K.st[p][j];v.clear();v2.clear();u q=of[p]+j;for(int a:K.en[p]){if(K.al[a]>NI/2)v.push_back(K.al[a]+K.pw[q]);if(E[k].ok&&K.an[a]>NI/2)v2.push_back(K.an[a]+K.pw[q]);q+=nb;}float x=lsum(v);if(x>NI/2)K.al[k]=x+K.s[k];x=lsum(v2);if(x>NI/2)K.an[k]=x+K.s[k];}}
 v.clear();v2.clear();for(int k:K.en[n]){if(K.al[k]>NI/2)v.push_back(K.al[k]);if(K.an[k]>NI/2)v2.push_back(K.an[k]);K.be[k]=0;if(E[k].ok)K.bn[k]=0;}
 float Z=lsum(v),ZN=lsum(v2);if(ZN<=NI/2)return 0;if(!learn)return Z-ZN;
 for(int p=n-1;p>0;p--){int nb=K.st[p].size();u q=of[p];for(int a:K.en[p]){v.clear();v2.clear();for(int j=0;j<nb;j++){int k=K.st[p][j];if(K.be[k]>NI/2)v.push_back(K.be[k]+K.s[k]+K.pw[q+j]);if(E[a].ok&&K.bn[k]>NI/2)v2.push_back(K.bn[k]+K.s[k]+K.pw[q+j]);}q+=nb;float x=lsum(v);if(x>NI/2)K.be[a]=x;x=lsum(v2);if(x>NI/2)K.bn[a]=x;}}
 for(int k=0;k<m;k++){float P=0,N=0;if(K.al[k]>NI/2&&K.be[k]>NI/2)P=exp(K.al[k]+K.be[k]-Z);if(K.an[k]>NI/2&&K.bn[k]>NI/2)N=exp(K.an[k]+K.bn[k]-ZN);float g=N-P;if(fabsf(g)>1e-3f)for(int j=0;j<E[k].nf;j++)upd(E[k].f[j]&MASK,g);}
 for(int p=1;p<n;p++){int nb=K.st[p].size();u q=of[p];for(int a:K.en[p]){for(int j=0;j<nb;j++){int k=K.st[p][j];float P=0,N=0;float w=K.pw[q+j];if(K.al[a]>NI/2&&K.be[k]>NI/2)P=exp(K.al[a]+w+K.s[k]+K.be[k]-Z);if(K.an[a]>NI/2&&K.bn[k]>NI/2)N=exp(K.an[a]+w+K.s[k]+K.bn[k]-ZN);float g=N-P;if(fabsf(g)>1e-3f){const Ed&l=E[a],&r=E[k];upd(mix(l.o[0],r.i[0])&MASK,g);upd(mix(l.o[0],r.i[1])&MASK,g);upd(mix(l.o[1],r.i[0])&MASK,g);upd(mix(l.o[1],r.i[1])&MASK,g);}}q+=nb;}}
 return Z-ZN;}
int main(int c,char**v){int ep=6,T=4;string out="model.bin";vector<string>F;for(int i=1;i<c;i++){string a=v[i];if(a=="-b")B=atoi(v[++i]);else if(a=="-e")ep=atoi(v[++i]);else if(a=="-l")L1=atof(v[++i]);else if(a=="-r")LR=atof(v[++i]);else if(a=="-c")cost=atof(v[++i]);else if(a=="-o")out=v[++i];else F.push_back(a);}
 MASK=(1u<<B)-1;W.assign(1u<<B,0);G2.assign(1u<<B,0);vector<vector<u>>D;for(auto&f:F){FILE*h=fopen(f.c_str(),"rb");fseek(h,0,SEEK_END);long z=ftell(h);rewind(h);D.emplace_back(z/4);if(fread(D.back().data(),4,z/4,h)!=(size_t)z/4)return 1;fclose(h);}
 vector<S>X;for(auto&d:D){size_t k=0;while(k<d.size()){S s;s.n=d[k++];s.m=d[k++];s.p=&d[k];for(u j=0;j<s.m;j++)k+=5+(d[k]>>20);X.push_back(s);}}printf("%zu sentences\n",X.size());mt19937 rg(1);
 float lr0=LR;for(int e=0;e<ep;e++){shuffle(X.begin(),X.end(),rg);LR=lr0*(1-0.85f*e/max(1,ep-1));vector<thread>th;vector<double>L(T,0);size_t CH=X.size()/20+1;
  for(size_t at=0;at<X.size();at+=CH){th.clear();size_t hi=min(X.size(),at+CH);for(int t=0;t<T;t++)th.emplace_back([&,t]{static thread_local Wk K;for(size_t i=at+t;i<hi;i+=T)L[t]+=step(X[i],K,true);});for(auto&x:th)x.join();
   if(L1>0)for(size_t i=0;i<W.size();i++){float d=L1*LR/sqrtf(G2[i]+1.f)*CH/1000.f;float&w=W[i];w=w>d?w-d:w<-d?w+d:0;}}
  double q=0;for(double x:L)q+=x;size_t nz=0;float mx=0;for(float w:W){nz+=w!=0;mx=max(mx,fabsf(w));}printf("pass %d loss %.4f nonzero %zu max %.2f\n",e+1,q/X.size(),nz,mx);fflush(stdout);}
 FILE*h=fopen(out.c_str(),"wb");fwrite(W.data(),4,W.size(),h);fclose(h);}
