"""Runs a SPICE netlist through KiCad's bundled ngspice.dll (shared ngspice API, via ctypes) and
returns the vectors of the last plot, or writes them as CSV.

Usage (64-bit Python 3; system Python or KiCad's):
    python -I spice.py circuit.cir [-o out.csv] [--vec v(out) --vec i(v1) ...]
    python -I spice.py --selftest

API:
    import spice as N
    plot, vecs = N.run_netlist(text)              # text: a full netlist with .tran/.ac/.dc/.op and .end
    N.write_csv(vecs, "out.csv")                  # one column per vector; complex vectors as name_re, name_im
    N.value_at(vecs["time"], vecs["v(out)"], t)   # linear interpolation

Notes:
- The DLL is C:/Program Files/KiCad/10.0/bin/ngspice.dll (env NGSPICE_DLL overrides). Its folder is added to the DLL
  search path, so its dependencies load. Code models (*.cm) next to it are not loaded unless --codemodels.
- The analysis runs in the foreground ("run"), so a call returns when the simulation is finished.
- The DLL keeps state for the process: each run_netlist() call first sends "remcirc" / "destroy all".
- ngspice messages are collected; lines with "error" make run_netlist raise NgspiceError.
"""
import argparse
import ctypes
import math
import os
import sys
from ctypes import c_bool, c_char_p, c_double, c_int, c_short, c_void_p, POINTER, Structure, CFUNCTYPE

DLL = os.environ.get("NGSPICE_DLL", "C:/Program Files/KiCad/10.0/bin/ngspice.dll")


class NgspiceError(RuntimeError):
    pass


class ngcomplex(Structure):
    _fields_ = [("cx_real", c_double), ("cx_imag", c_double)]


class vector_info(Structure):
    # sharedspice.h: struct vector_info { char *v_name; int v_type; short v_flags; double *v_realdata;
    #                                     ngcomplex_t *v_compdata; int v_length; }
    _fields_ = [("v_name", c_char_p), ("v_type", c_int), ("v_flags", c_short), ("v_realdata", POINTER(c_double)),
                ("v_compdata", POINTER(ngcomplex)), ("v_length", c_int)]


# callbacks (sharedspice.h): SendChar, SendStat, ControlledExit, SendData, SendInitData, BGThreadRunning
SendChar = CFUNCTYPE(c_int, c_char_p, c_int, c_void_p)
SendStat = CFUNCTYPE(c_int, c_char_p, c_int, c_void_p)
ControlledExit = CFUNCTYPE(c_int, c_int, c_bool, c_bool, c_int, c_void_p)
SendData = CFUNCTYPE(c_int, c_void_p, c_int, c_int, c_void_p)
SendInitData = CFUNCTYPE(c_int, c_void_p, c_int, c_void_p)
BGThreadRunning = CFUNCTYPE(c_int, c_bool, c_int, c_void_p)


class Ngspice:
    _inst = None

    def __init__(self, dll=DLL):
        if not os.path.isfile(dll):
            raise NgspiceError("ngspice.dll not found: %s (set NGSPICE_DLL)" % dll)
        if hasattr(os, "add_dll_directory"):
            self._dlldir = os.add_dll_directory(os.path.dirname(os.path.abspath(dll)))
        self.lib = ctypes.CDLL(dll)
        self.out = []
        self.exited = None
        self._cbs = (SendChar(self._char), SendStat(lambda s, i, u: 0), ControlledExit(self._exit),
                     SendData(lambda *a: 0), SendInitData(lambda *a: 0), BGThreadRunning(lambda *a: 0))
        L = self.lib
        L.ngSpice_Init.argtypes = [SendChar, SendStat, ControlledExit, SendData, SendInitData, BGThreadRunning, c_void_p]
        L.ngSpice_Init.restype = c_int
        L.ngSpice_Command.argtypes = [c_char_p]
        L.ngSpice_Command.restype = c_int
        L.ngSpice_Circ.argtypes = [POINTER(c_char_p)]
        L.ngSpice_Circ.restype = c_int
        L.ngSpice_CurPlot.restype = c_char_p
        L.ngSpice_AllVecs.argtypes = [c_char_p]
        L.ngSpice_AllVecs.restype = POINTER(c_char_p)
        L.ngGet_Vec_Info.argtypes = [c_char_p]
        L.ngGet_Vec_Info.restype = POINTER(vector_info)
        rc = L.ngSpice_Init(*self._cbs, None)
        if rc != 0:
            raise NgspiceError("ngSpice_Init returned %d" % rc)

    @classmethod
    def get(cls):
        if cls._inst is None:
            cls._inst = Ngspice()
        return cls._inst

    def _char(self, s, ident, user):
        t = s.decode("utf-8", "replace") if s else ""
        for p in ("stdout ", "stderr "):
            if t.startswith(p):
                t = t[len(p):]
        self.out.append(t)
        return 0

    def _exit(self, status, unload, quit_, ident, user):
        self.exited = status
        return 0

    def cmd(self, c):
        return self.lib.ngSpice_Command(c.encode("utf-8"))

    def circ(self, lines):
        arr = (c_char_p * (len(lines) + 1))()
        for i, ln in enumerate(lines):
            arr[i] = ln.encode("utf-8")
        arr[len(lines)] = None
        return self.lib.ngSpice_Circ(arr)

    def vectors(self, plot=None):
        plot = plot or self.lib.ngSpice_CurPlot().decode()
        names, p, i = [], self.lib.ngSpice_AllVecs(plot.encode()), 0
        while p[i]:
            names.append(p[i].decode())
            i += 1
        out = {}
        for n in names:
            vi = self.lib.ngGet_Vec_Info(("%s.%s" % (plot, n)).encode())
            if not vi:
                continue
            v = vi.contents
            ln = v.v_length
            if v.v_realdata:
                out[n.lower()] = [v.v_realdata[k] for k in range(ln)]
            elif v.v_compdata:
                out[n.lower()] = [complex(v.v_compdata[k].cx_real, v.v_compdata[k].cx_imag) for k in range(ln)]
        # ngspice names node voltages by the node ("out") and source currents "v1#branch"; add the usual
        # spellings v(out) and i(v1) as aliases so callers can use either
        scales = ("time", "frequency", "v-sweep", "i-sweep", "temp-sweep")
        for n in list(out):
            if n.endswith("#branch"):
                out.setdefault("i(%s)" % n[:-7], out[n])
            elif "(" not in n and n not in scales:
                out.setdefault("v(%s)" % n, out[n])
        return plot, out


def run_netlist(text, codemodels=False):
    """Load and run one netlist; return (plot name, {vector name (lower case): list of float or complex})."""
    ng = Ngspice.get()
    ng.out.clear()
    ng.cmd("destroy all")
    ng.cmd("remcirc")
    if codemodels:
        d = os.path.dirname(os.path.abspath(DLL))
        for cm in ("analog", "digital", "spice2poly", "xtradev", "xtraevt", "table", "tlines"):
            p = os.path.join(d, cm + ".cm")
            if os.path.isfile(p):
                ng.cmd("codemodel " + p.replace("\\", "/"))
    lines = [ln for ln in text.replace("\r", "").split("\n")]
    if not any(ln.strip().lower() == ".end" for ln in lines):
        lines.append(".end")
    ng.circ(lines)
    errs = [m for m in ng.out if "error" in m.lower() and "no error" not in m.lower()]
    if errs:
        raise NgspiceError("netlist not accepted:\n" + "\n".join(errs))
    ng.cmd("run")
    errs = [m for m in ng.out if "error" in m.lower() and "no error" not in m.lower()]
    # a transient that gives up ("Timestep too small ... run simulation(s) aborted") contains no "error"
    errs += [m for m in ng.out if "timestep too small" in m.lower() or "simulation(s) aborted" in m.lower()]
    if errs:
        raise NgspiceError("simulation failed:\n" + "\n".join(errs))
    return ng.vectors()


def messages():
    return list(Ngspice.get().out)


def write_csv(vecs, path, names=None):
    names = [n.lower() for n in names] if names else [k for k in vecs if not (k.startswith("v(") or k.startswith("i("))
                                                       or k[2:-1] not in vecs and k[2:-1] + "#branch" not in vecs]
    scale = [n for n in ("time", "frequency", "v-sweep", "i-sweep", "temp-sweep") if n in vecs]
    if scale and scale[0] in names:
        names.remove(scale[0])
    if scale:
        names = [scale[0]] + names
    n = max(len(vecs[k]) for k in names)
    head = []
    for k in names:
        if vecs[k] and isinstance(vecs[k][0], complex):
            head += [k + "_re", k + "_im"]
        else:
            head.append(k)
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(",".join(head) + "\n")
        for i in range(n):
            row = []
            for k in names:
                v = vecs[k][i] if i < len(vecs[k]) else ""
                if isinstance(v, complex):
                    row += ["%.9g" % v.real, "%.9g" % v.imag]
                else:
                    row.append("" if v == "" else "%.9g" % v)
            f.write(",".join(row) + "\n")


def value_at(xs, ys, x):
    for i in range(1, len(xs)):
        if xs[i] >= x:
            x0, x1, y0, y1 = xs[i - 1], xs[i], ys[i - 1], ys[i]
            return y0 if x1 == x0 else y0 + (y1 - y0) * (x - x0) / (x1 - x0)
    return ys[-1]


ABORT_TEST = "\n".join(["abort test", "C1 1 0 1p", "I1 0 1 1m", "S1 1 0 1 0 SM",
                        ".model SM SW(VT=0.5 VH=0 RON=1u ROFF=1G)", ".tran 1u 1m", ".end"])
RC_TEST = """RC step test: R 1k, C 1u, tau = 1 ms
V1 in 0 PULSE(0 1 0 1n 1n 1 2)
R1 in out 1k
C1 out 0 1u IC=0
.tran 1u 5m 0 1u uic
.end
"""


def selftest(csv=None):
    """RC charging: v(out)(t) = 1 - exp(-t/tau), tau = R*C = 1k * 1u = 1 ms (calculated). Checked at t = tau, 2 tau,
    3 tau against the formula, tolerance 0.5 % of the 1 V step."""
    plot, v = run_netlist(RC_TEST)
    ok = True
    for k in (1, 2, 3):
        t = k * 1e-3
        got = value_at(v["time"], v["v(out)"], t)
        want = 1 - math.exp(-k)
        good = abs(got - want) < 0.005
        ok &= good
        print("%s ngspice RC: v(out) at %d tau = %.4f V, formula 1 - e^-%d = %.4f V" % (
            "PASS" if good else "FAIL", k, got, k, want))
    if csv:
        write_csv(v, csv, ["v(out)", "v(in)"])
        print("wrote", csv)
    # an aborted transient must raise, not return a truncated run: a switch with no hysteresis across a 1 pF
    # capacitor charged by 1 mA chatters until ngspice gives up ("Timestep too small")
    try:
        run_netlist(ABORT_TEST)
        print("FAIL ngspice abort: a transient that ngspice aborts was returned as a result")
        ok = False
    except NgspiceError as e:
        print("PASS ngspice abort: an aborted transient raises (%s)" % str(e).strip().splitlines()[-1][:60])
    print("%s spice selftest (plot %s, %d points)" % ("PASS" if ok else "FAIL", plot, len(v["time"])))
    return 0 if ok else 1


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("netlist", nargs="?")
    ap.add_argument("-o", "--out")
    ap.add_argument("--vec", action="append")
    ap.add_argument("--codemodels", action="store_true")
    ap.add_argument("--selftest", action="store_true")
    ap.add_argument("--log", action="store_true", help="print ngspice's messages")
    a = ap.parse_args(argv)
    if a.selftest:
        return selftest(a.out)
    if not a.netlist:
        ap.error("netlist or --selftest")
    with open(a.netlist, encoding="utf-8") as f:
        text = f.read()
    try:
        plot, v = run_netlist(text, a.codemodels)
    except NgspiceError as e:
        print("FAIL", e)
        return 1
    if a.log:
        print("\n".join(messages()))
    out = a.out or os.path.splitext(a.netlist)[0] + ".csv"
    write_csv(v, out, a.vec)
    print("PASS plot %s: %d vectors, %d points -> %s" % (plot, len(v), max(len(x) for x in v.values()), out))
    return 0


if __name__ == "__main__":
    sys.exit(main())
