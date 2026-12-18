# Windows PowerShell 5.1. Inspect only the active, already imported document.
param(
    [Parameter(Mandatory)][ValidateSet('AutoCAD','SolidWorks')][string]$Application,
    [Parameter(Mandatory)][string]$Manifest
)
$ErrorActionPreference='Stop'
Set-StrictMode -Version Latest
$job=Get-Content -Raw -LiteralPath $Manifest -Encoding UTF8 | ConvertFrom-Json
if($job.format -ne 'fabframe-manufacturing-package' -or $job.units -ne 'mm'){throw 'Unexpected manifest'}
$g=$job.geometry
$w=[double]$g.overallMm.width
$d=[double]$g.overallMm.depth
$s=[double]$g.shsMm.side
$t=[double]$g.shsMm.wall
if($Application -eq 'AutoCAD'){
    $app=[Runtime.InteropServices.Marshal]::GetActiveObject('AutoCAD.Application')
    $doc=$app.ActiveDocument
    if($doc.GetVariable('INSUNITS') -ne 4){throw 'Require millimetres'}
    function Get-EdgeKey($a,$b){
        $keys=foreach($p in @($a,$b)){
            if([Math]::Abs($p[2]) -gt 1e-6){throw 'Non-planar DXF'}
            '{0:F5}/{1:F5}' -f $p[0],$p[1]
        }
        ($keys | Sort-Object) -join '|'
    }
    $actual=foreach($line in $doc.ModelSpace){
        if($line.ObjectName -ne 'AcDbLine' -or $line.Layer -ne 'FRAME'){throw 'Unexpected entity'}
        Get-EdgeKey $line.StartPoint $line.EndPoint
    }
    $expected=foreach($m in $job.members){
        if($m.axis -ne 'Z' -and [math]::Abs($m.originMm[2]+$s-$g.overallMm.height) -gt 1e-6){continue}
        $x=[double]$m.originMm[0]
        $y=[double]$m.originMm[1]
        $u=if($m.axis -eq 'X'){$w-$s}else{$x+$s}
        $v=if($m.axis -eq 'Y'){$d-$s}else{$y+$s}
        Get-EdgeKey @($x,$y,0) @($u,$y,0)
        Get-EdgeKey @($u,$y,0) @($u,$v,0)
        Get-EdgeKey @($u,$v,0) @($x,$v,0)
        Get-EdgeKey @($x,$v,0) @($x,$y,0)
    }
    if($actual.Count -ne 32 -or (Compare-Object $expected $actual)){throw 'DXF line mismatch'}
    $title=$doc.Name
    $check='32 FRAME lines, endpoints, units'
}else{
    $app=[Runtime.InteropServices.Marshal]::GetActiveObject('SldWorks.Application')
    $doc=$app.ActiveDoc
    $title=$doc.GetTitle()
    # Import STEP as a multi-body part. COM body mass properties use SI.
    $bodies=@($doc.GetBodies2(0,$false))
    if($bodies.Count -ne $g.members){throw 'Check part import options and body count'}
    $actual=foreach($body in $bodies){
        $properties=$body.GetMassProperties(1.0)
        [double]$properties[3]*1e9
    }
    $expected=foreach($m in $job.members){4*$t*($s-$t)*$m.lengthMm}
    $actual=@($actual | Sort-Object)
    $expected=@($expected | Sort-Object)
    for($i=0;$i -lt $actual.Count;$i++){
        if([math]::Abs($actual[$i]-$expected[$i]) -gt $expected[$i]*1e-6){throw 'Volume mismatch'}
    }
    $check='Solid count and sorted volumes'
}
[pscustomobject]${Application=$Application;Document=$title;Project=$job.project;Revision=$job.revision;Check=$check;Result='PASS';UTC=[datetime]::UtcNow.ToString('o');ManifestSHA256=(Get-FileHash -LiteralPath $Manifest -Algorithm SHA256).Hash} | ConvertTo-Json
