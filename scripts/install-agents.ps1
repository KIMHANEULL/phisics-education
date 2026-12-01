# Installs this repo's subagent team and skills for all projects on this PC:
#   agents -> %USERPROFILE%\.claude\agents\*.md
#   skills -> %USERPROFILE%\.claude\skills\<name>\SKILL.md
# Copies from this local clone when run from it (works even if the repo is private);
# otherwise downloads from GitHub. Old-name agent files are moved to .claude\agents-old, not deleted.
$ErrorActionPreference = 'Stop'
$local = if ($PSScriptRoot) { Join-Path (Split-Path $PSScriptRoot -Parent) '.claude' } else { $null }
$useLocal = $local -and (Test-Path (Join-Path $local 'agents'))
$base = 'https://raw.githubusercontent.com/KIMHANEULL/phisics-education/claude/explore-all-y9sauy/.claude/'
function Get-RepoFile($rel, $out) {
  if ($useLocal) { Copy-Item -Force (Join-Path $local $rel) $out }
  else { Invoke-WebRequest -UseBasicParsing -Uri ($base + ($rel -replace '\\', '/')) -OutFile $out }
}

$dst  = Join-Path $env:USERPROFILE '.claude\agents'
$new  = 'tricky','picky','tidy','artsy','sharpy','fizzy','handy','grumpy','geeky','nerdy','sniffy','chatty','sunny'
$old  = 'exam-writer','exam-checker','hwp-operator','manim-director','video-qa','lab-analyst','web-builder','security-guard','code-reviewer','error-hunter','physics-checker','quiz','doc','movie','eagle','rocket','pixel','lock','lens','newton','hunter','peeky','clicky'
$skills = 'security-check'

"source: $(if ($useLocal) { $local } else { $base })"
New-Item -ItemType Directory -Force $dst | Out-Null
$oldDir = Join-Path $env:USERPROFILE '.claude\agents-old'
foreach ($n in $old) {
  $f = Join-Path $dst "$n.md"
  if (Test-Path $f) { New-Item -ItemType Directory -Force $oldDir | Out-Null; Move-Item -Force $f $oldDir; "moved old: $n.md -> agents-old\" }
}
foreach ($n in $new) {
  Get-RepoFile "agents\$n.md" (Join-Path $dst "$n.md")
  $line = (Get-Content (Join-Path $dst "$n.md") -Encoding UTF8 -TotalCount 2)[1]
  "installed agent: $n.md  ($line)"
}
foreach ($s in $skills) {
  $sd = Join-Path $env:USERPROFILE ".claude\skills\$s"
  New-Item -ItemType Directory -Force $sd | Out-Null
  Get-RepoFile "skills\$s\SKILL.md" (Join-Path $sd 'SKILL.md')
  "installed skill: /$s"
}
"done. $((Get-ChildItem (Join-Path $dst '*.md')).Count) agents, $($skills.Count) skill(s). Restart Claude Code to load them."
