"""Independent integration and dense eigensolution on the exported frame mesh.
Requires NumPy. No solver code is shared with frame.js.
"""
import numpy as np

def verify_frame(report):
    p, result = report["inputs"], report["frame"]
    mesh=result["mesh"]
    points=np.array(mesh["nodes"])
    nd=points.size*2
    K=np.zeros((nd,nd))
    H=np.zeros_like(K)
    f=np.zeros(nd)
    W,D,h,s,t,E,nu,rho=(float(p[k]) for k in ("w","d","h","s","t","elastic","nu","material"))
    A=4*t*(s-t)
    I=(s**4-(s-2*t)**4)/12
    G=E/(2+2*nu)
    J=(s-t)**3*t
    lengths=[W-s,D-s,h-s/2]
    cuts=[W-2*s,D-2*s,h]
    g=9.80665 if p["gravity"]=="on" else 0
    rows=[]
    # Global derivatives are formed from Hermite polynomials and vector products.
    u,w=np.polynomial.legendre.leggauss(3)
    for i,j,_ in mesh["segments"]:
        dx=points[j]-points[i]
        length=np.linalg.norm(dx)
        e=dx/length
        plane=np.eye(3)-np.outer(e,e)
        axis=np.argmax(e)
        assert np.isclose(e[axis],1)
        load=np.array([0.,0.,-g*A*rho*1e-9*cuts[axis]/lengths[axis]])
        ids=np.r_[6*i:6*i+6,6*j:6*j+6]
        work=np.eye(12).reshape(12,4,3)
        a,r,b,q=work.transpose(1,0,2)
        bend_a,bend_b=np.cross(r,e),np.cross(q,e)
        stretch=(b-a)@e/length
        twist=(q-r)@e/length
        idx=np.ix_(ids,ids)
        K[idx]+=length*(E*A*np.outer(stretch,stretch)+G*J*np.outer(twist,twist))
        geometric=np.zeros((12,12))
        for x,dt in zip((u+1)/2,w*length/2):
            y=(a*(1-3*x*x+2*x**3)+b*(3*x*x-2*x**3))@plane
            y+=length*((x-2*x*x+x**3)*bend_a+(-x*x+x**3)*bend_b)
            y+=((1-x)*a+x*b)@np.outer(e,e)
            slope=(6*x-6*x*x)*((b-a)@plane)/length
            slope+=(1-4*x+3*x*x)*bend_a+(3*x*x-2*x)*bend_b
            curvature=(6-12*x)*((b-a)@plane)/length**2
            curvature+=((6*x-4)*bend_a+(6*x-2)*bend_b)/length
            K[idx]+=dt*E*I*(curvature@curvature.T)
            geometric+=dt*(slope@slope.T)
            f[ids]+=dt*(y@load)
        rows.append((ids,stretch,geometric))
    feet=np.where(points[:,2]==0)[0]
    assert len(feet)==4
    start=np.ones(nd,bool)
    for i in feet:
        start[6*i:6*i+(6 if p["support"]=="fixed" else 3)]=False
    for i in result["loaded"]:
        f[6*i:6*i+3]+=np.array([float(p["fx"]),float(p["fy"]),-float(p["fz"])])/len(result["loaded"])
    free=np.ix_(start,start)
    solution=np.zeros(nd)
    solution[start]=np.linalg.solve(K[free],f[start])
    np.testing.assert_allclose(solution.reshape(-1,6)[:,:3],mesh["deformed"],rtol=1e-6,atol=1e-8)
    forces=(K@solution-f).reshape(-1,6)
    for reaction in result["reactions"]:
        i=np.argmin(np.linalg.norm(points-np.array(reaction["xyz"]),axis=1))
        np.testing.assert_allclose(forces[i],reaction["force"]+reaction["moment"],rtol=1e-6,atol=2e-5)
    for ids,stretch,geometric in rows:
        H[np.ix_(ids,ids)]-=E*A*(stretch@solution[ids])*geometric
    inverse=np.linalg.inv(np.linalg.cholesky(K[free]))
    mu=np.linalg.eigvalsh(inverse@H[free]@inverse.T)[-1]
    if result["lambda"] is not None:
        np.testing.assert_allclose(1/mu,result["lambda"],rtol=2e-6)
    else:
        assert mu<1e-10
    print("PASS independent quadrature, reactions and eigenvalue",p["design"],result["lambda"],flush=True)

if __name__=="__main__":
    import json,sys
    if sys.argv[1]=="--sweep":
        count=0
        for line in sys.stdin:
            verify_frame(json.loads(line))
            count+=1
        assert count==54
        print("PASS all 54 frame combinations")
    else:
        with open(sys.argv[1],encoding="utf-8") as source:
            verify_frame(json.load(source))
