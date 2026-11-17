"""Jadwal otomatis lewat Windows Task Scheduler (folder tugas \\PabrikShorts\\)."""
import re
import subprocess
import sys

from .dasar import AKAR, TANPA_JENDELA

NAMA, FOLDER = "Otomatis", "\\PabrikShorts\\"


def _ps(skrip):
    r = subprocess.run(["powershell", "-NoProfile", "-NonInteractive", "-Command", skrip],
                       capture_output=True, text=True, creationflags=TANPA_JENDELA)
    if r.returncode != 0:
        raise RuntimeError(r.stderr.strip() or r.stdout.strip())
    return r.stdout.strip()


def pasang(jam):
    for j in jam:
        if not re.fullmatch(r"([01]\d|2[0-3]):[0-5]\d", j):
            raise SystemExit(f"Format jam salah: {j} (contoh benar: 07:30, 19:00)")
    pyw = AKAR / ".venv" / "Scripts" / "pythonw.exe"
    if not pyw.exists():
        pyw = sys.executable
    skrip = AKAR / "jalankan.py"
    pemicu = ",".join(f"(New-ScheduledTaskTrigger -Daily -At '{j}')" for j in jam)
    _ps(
        f"$a = New-ScheduledTaskAction -Execute '{pyw}' -Argument '\"{skrip}\" otomatis' -WorkingDirectory '{AKAR}';"
        f"$t = @({pemicu});"
        "$s = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries "
        "-ExecutionTimeLimit (New-TimeSpan -Hours 2) -MultipleInstances IgnoreNew;"
        f"Register-ScheduledTask -TaskName '{NAMA}' -TaskPath '{FOLDER}' -Action $a -Trigger $t -Settings $s "
        "-Description 'Pabrik Shorts: membuat dan mengunggah 1 YouTube Short' -Force | Out-Null"
    )


def hapus():
    _ps(f"Unregister-ScheduledTask -TaskName '{NAMA}' -TaskPath '{FOLDER}' -Confirm:$false -ErrorAction SilentlyContinue")


def info():
    try:
        out = _ps(
            f"$t = Get-ScheduledTask -TaskName '{NAMA}' -TaskPath '{FOLDER}' -ErrorAction Stop;"
            "$i = $t | Get-ScheduledTaskInfo;"
            "$jam = ($t.Triggers | ForEach-Object { ([datetime]$_.StartBoundary).ToString('HH:mm') }) -join ', ';"
            "'jam=' + $jam; 'berikut=' + $i.NextRunTime; 'terakhir=' + $i.LastRunTime; 'hasil=' + $i.LastTaskResult; 'status=' + $t.State"
        )
    except (RuntimeError, OSError):  # OSError: bukan Windows (mis. server cloud), tidak ada PowerShell
        return None
    return dict(b.split("=", 1) for b in out.splitlines() if "=" in b)
