# CIM CreationDate as FILETIME UTC: the value a row's startedAt carries and kill compares
function Get-Stamp($proc) { $proc.CreationDate.ToFileTimeUtc().ToString() }
