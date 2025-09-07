import { useEffect, useState } from "react";
import SegmentedControl from "./SegmentedControl";
import { getPref, setPref } from "../state/ui_prefs";

export type TurnMode = "normal" | "semantic" | "disabled";
export type Eagerness = "auto" | "low" | "medium" | "high";

export type TurnPrefs = {
  mode: TurnMode;
  threshold: number;
  prefixMs: number;
  silenceMs: number;
  eagerness: Eagerness;
};

type Props = {
  onChange?: (prefs: TurnPrefs) => void;
};

export default function TurnDetectionControls({ onChange }: Props) {
  const [mode, setMode] = useState<TurnMode>(() => (getPref("mode") as TurnMode) ?? "normal");
  const [threshold, setThreshold] = useState<number>(() => (getPref("threshold") as number) ?? 0.5);
  const [prefixMs, setPrefixMs] = useState<number>(() => (getPref("prefixMs") as number) ?? 300);
  const [silenceMs, setSilenceMs] = useState<number>(() => (getPref("silenceMs") as number) ?? 500);
  const [eagerness, setEagerness] = useState<Eagerness>(() => (getPref("eagerness") as Eagerness) ?? "auto");

  useEffect(() => {
    setPref("mode", mode);
  }, [mode]);
  useEffect(() => { setPref("threshold", threshold); }, [threshold]);
  useEffect(() => { setPref("prefixMs", prefixMs); }, [prefixMs]);
  useEffect(() => { setPref("silenceMs", silenceMs); }, [silenceMs]);
  useEffect(() => { setPref("eagerness", eagerness); }, [eagerness]);

  useEffect(() => {
    onChange?.({ mode, threshold, prefixMs, silenceMs, eagerness });
  }, [mode, threshold, prefixMs, silenceMs, eagerness]);

  return (
    <div>
      <label>Automatic turn detection</label>
      <SegmentedControl
        options={[
          { id: "normal", label: "Normal" },
          { id: "semantic", label: "Semantic" },
          { id: "disabled", label: "Disabled" },
        ]}
        value={mode}
        onChange={(v) => setMode(v as TurnMode)}
        ariaLabel="Turn detection mode"
      />

      {mode === "normal" && (
        <div style={{ marginTop: 12 }}>
          <div className="row">
            <label htmlFor="threshold">Threshold <span className="muted">(0.0 — 1.0)</span></label>
            <input
              id="threshold"
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={threshold}
              onChange={(e) => setThreshold(Number((e.target as HTMLInputElement).value))}
            />
            <div className="legend"><span>0.0</span><span style={{ margin: "0 8px" }}>{threshold.toFixed(2)}</span><span>1.0</span></div>
          </div>
          <div className="grid2">
            <div>
              <label htmlFor="prefix">Prefix (ms)</label>
              <input id="prefix" type="number" min={0} step={50} value={prefixMs} onChange={(e) => setPrefixMs(Math.max(0, Number(e.target.value)))} />
            </div>
            <div>
              <label htmlFor="silence">Silence (ms)</label>
              <input id="silence" type="number" min={0} step={50} value={silenceMs} onChange={(e) => setSilenceMs(Math.max(0, Number(e.target.value)))} />
            </div>
          </div>
        </div>
      )}

      {mode === "semantic" && (
        <div className="row" style={{ marginTop: 12 }}>
          <label htmlFor="eagerness">Eagerness</label>
          <select id="eagerness" value={eagerness} onChange={(e) => setEagerness(e.target.value as Eagerness)}>
            <option value="auto">Auto</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>
      )}
    </div>
  );
}

