"""Run from repo root with Node 22 and wntr 1.4.0. Direct EPANET 2.2 INP check."""
import json
from pathlib import Path
import subprocess
import tempfile
from wntr.epanet.toolkit import ENepanet

script = r"""
const {solve,inp}=require('./apps/pumpops/network.js');
const link={path:'West,A',csv:require('./apps/pumpops/pumps.js').demo()};
const factors=[1,0.6,1.5];
const runs=factors.map(f=>solve('West,R,0,2\nA,J,0,0\nB,J,15,8\nC,J,22,12',
  'A,B,300,100,125\nA,C,400,100,120',f,link));
console.log(JSON.stringify({inp:inp(runs[0],factors),
  results:runs.map(r=>[r.pump.q,...r.nodes.slice(1).map(n=>n.h)])}));
"""
case = json.loads(subprocess.check_output(["node", "-e", script]))
with tempfile.TemporaryDirectory() as folder:
    base = Path(folder) / "network"
    base.with_suffix(".inp").write_text(case["inp"], encoding="ascii")
    engine = ENepanet(version=2.2)
    engine.ENopen(*(str(base.with_suffix(ext)) for ext in [".inp", ".rpt", ".bin"]))
    try:
        engine.ENopenH()
        engine.ENinitH(0)
        for hour, expected in enumerate(case["results"]):
            assert engine.ENrunH() == hour * 3600
            # INP link order P1, P2, U1. Junction order A, B, C. EN_FLOW=8, EN_HEAD=10.
            actual = [engine.ENgetlinkvalue(3, 8)] + [engine.ENgetnodevalue(i, 10) for i in (1, 2, 3)]
            print(hour, actual, expected, flush=True)
            assert abs(actual[0] - expected[0]) < 0.001
            # Allow for rounded SI Hazen-Williams coefficient and diameter exponent.
            assert max(abs(x-y) for x,y in zip(actual[1:], expected[1:])) < 0.1
            assert engine.ENnextH() == 3600
    finally:
        engine.ENcloseH()
        engine.ENclose()
