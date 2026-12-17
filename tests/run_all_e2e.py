import subprocess
import sys

SCRIPTS = [
    r"D:\Development\projects\nile-audit-dashboard\tests\e2e_phase1.py",
    r"D:\Development\projects\nile-audit-dashboard\tests\e2e_phase2.py",
    r"D:\Development\projects\nile-audit-dashboard\tests\e2e_phase3.py",
    r"D:\Development\projects\nile-audit-dashboard\tests\e2e_phase4.py",
    r"D:\Development\projects\nile-audit-dashboard\tests\e2e_security_audit.py",
]


def main():
    for s in SCRIPTS:
        print(f"\n=== Running {s} ===")
        res = subprocess.run([sys.executable, s], check=False)
        if res.returncode != 0:
            print(f"[FAIL] {s} exited with {res.returncode}")
            sys.exit(res.returncode)
    print("\n==========================================")
    print("FULL 4-PHASE E2E REGRESSION GATE PASSED!")
    print("==========================================")


if __name__ == "__main__":
    main()
