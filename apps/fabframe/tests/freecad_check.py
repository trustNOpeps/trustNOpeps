"""FreeCAD headless import, FCStd save, reopen and volume verification.
Run on STEP files produced by the release browser tests, without evaluating macros.
"""
import json
import math
import pathlib
import sys
import tempfile
import FreeCAD as App
import Part

def check(shape, g):
    assert shape.isValid()
    assert len(shape.Solids)==g["members"]
    assert math.isclose(shape.Volume,g["solidVolumeMm3"],rel_tol=1e-7)
    box=shape.BoundBox
    for axis,key in zip([box.XLength,box.YLength,box.ZLength],["width","depth","height"]):
        assert abs(axis-g["overallMm"][key])<1e-5
    assert all(solid.isValid() for solid in shape.Solids)

def run(source):
    g=json.loads(source.with_suffix(".json").read_text())["geometry"]
    obj=Part.read(str(source))
    check(obj,g)
    with tempfile.TemporaryDirectory() as td:
        target=str(pathlib.Path(td)/"inspection.FCStd")
        doc=App.newDocument("Review")
        feature=doc.addObject("Part::Feature","Frame")
        feature.Shape=obj
        doc.recompute()
        doc.saveAs(target)
        App.closeDocument(doc.Name)
        doc=App.openDocument(target)
        check(doc.getObject("Frame").Shape,g)
        App.closeDocument(doc.Name)
    print("PASS FreeCAD STEP and FCStd reopen",source.name,g["members"],flush=True)

if __name__=="__main__":
    print("FreeCAD",App.Version()[:3],flush=True)
    paths=sorted(pathlib.Path(sys.argv[1]).glob("*.step"))
    assert len(paths)==4
    for source in paths:
        run(source)
