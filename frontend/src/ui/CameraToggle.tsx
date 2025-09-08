import { useEffect, useState } from "react";
import { getPref, setPref } from "../state/ui_prefs";

type Props = {
  onChange?: (enabled: boolean) => void;
};

export default function CameraToggle({ onChange }: Props) {
  const [enabled, setEnabled] = useState<boolean>(() => (getPref("allowCamera") as boolean) ?? false);

  useEffect(() => {
    setPref("allowCamera", enabled);
    onChange?.(enabled);
  }, [enabled]);

  return (
    <label style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
      <input
        type="checkbox"
        checked={enabled}
        onChange={(e) => setEnabled((e.target as HTMLInputElement).checked)}
      />
      Allow camera capture requests
    </label>
  );
}

