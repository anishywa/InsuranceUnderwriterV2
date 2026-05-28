import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createDriver } from "@/lib/api";
import type { DriverFormData } from "@/lib/types";

const COVERAGE_OPTIONS = [
  { value: "liability", label: "Liability" },
  { value: "collision", label: "Collision" },
  { value: "comprehensive", label: "Comprehensive" },
  { value: "UM", label: "Uninsured Motorist" },
  { value: "PIP", label: "PIP" },
  { value: "medpay", label: "MedPay" },
];

const EMPTY: DriverFormData = {
  name: "",
  dob: "",
  license_state: "",
  license_issue_date: "",
  zip: "",
  vehicle_year: new Date().getFullYear(),
  vehicle_make: "",
  vehicle_model: "",
  vin: "",
  annual_mileage: 12000,
  prior_accidents_count: 0,
  prior_accidents_dates: "",
  prior_violations_count: 0,
  prior_violations_dates: "",
  coverage_requested: [],
};

interface Props {
  onDriverCreated: (id: number) => void;
}

export function DriverForm({ onDriverCreated }: Props) {
  const [form, setForm] = useState<DriverFormData>(EMPTY);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function field<K extends keyof DriverFormData>(key: K) {
    return (e: React.ChangeEvent<HTMLInputElement>) => {
      const raw = e.target.value;
      setForm((prev) => ({
        ...prev,
        [key]: typeof prev[key] === "number" ? (raw === "" ? 0 : Number(raw)) : raw,
      }));
    };
  }

  function toggleCoverage(val: string) {
    setForm((prev) => ({
      ...prev,
      coverage_requested: prev.coverage_requested.includes(val)
        ? prev.coverage_requested.filter((c) => c !== val)
        : [...prev.coverage_requested, val],
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const id = await createDriver(form);
      onDriverCreated(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label>Full Name</Label>
          <Input required placeholder="Jane Smith" value={form.name} onChange={field("name")} />
        </div>
        <div className="space-y-1">
          <Label>Date of Birth</Label>
          <Input required type="date" value={form.dob} onChange={field("dob")} />
        </div>
        <div className="space-y-1">
          <Label>License State</Label>
          <Input required placeholder="CA" maxLength={2} value={form.license_state} onChange={field("license_state")} />
        </div>
        <div className="space-y-1">
          <Label>License Issue Date</Label>
          <Input required type="date" value={form.license_issue_date} onChange={field("license_issue_date")} />
        </div>
        <div className="space-y-1">
          <Label>ZIP Code</Label>
          <Input required placeholder="90210" value={form.zip} onChange={field("zip")} />
        </div>
        <div className="space-y-1">
          <Label>Annual Mileage</Label>
          <Input required type="number" min={0} value={form.annual_mileage} onChange={field("annual_mileage")} />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="space-y-1">
          <Label>Vehicle Year</Label>
          <Input required type="number" min={1900} max={2100} value={form.vehicle_year} onChange={field("vehicle_year")} />
        </div>
        <div className="space-y-1">
          <Label>Make</Label>
          <Input required placeholder="Toyota" value={form.vehicle_make} onChange={field("vehicle_make")} />
        </div>
        <div className="space-y-1">
          <Label>Model</Label>
          <Input required placeholder="Camry" value={form.vehicle_model} onChange={field("vehicle_model")} />
        </div>
      </div>

      <div className="space-y-1">
        <Label>VIN (optional)</Label>
        <Input placeholder="1HGCM82633A004352" value={form.vin} onChange={field("vin")} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label>Prior Accidents (#)</Label>
          <Input type="number" min={0} value={form.prior_accidents_count} onChange={field("prior_accidents_count")} />
        </div>
        <div className="space-y-1">
          <Label>Accident Dates</Label>
          <Input placeholder="2022-03, 2023-11" value={form.prior_accidents_dates} onChange={field("prior_accidents_dates")} />
        </div>
        <div className="space-y-1">
          <Label>Prior Violations (#)</Label>
          <Input type="number" min={0} value={form.prior_violations_count} onChange={field("prior_violations_count")} />
        </div>
        <div className="space-y-1">
          <Label>Violation Dates</Label>
          <Input placeholder="2023-06" value={form.prior_violations_dates} onChange={field("prior_violations_dates")} />
        </div>
      </div>

      <div className="space-y-1">
        <Label>Coverage Requested</Label>
        <div className="flex flex-wrap gap-2 pt-1">
          {COVERAGE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => toggleCoverage(opt.value)}
              className={`px-3 py-1 rounded-full text-xs border transition-colors ${
                form.coverage_requested.includes(opt.value)
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-background text-foreground border-border hover:bg-accent"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Button type="submit" disabled={loading} className="w-full">
        {loading ? "Saving…" : "Save Driver & Continue to Chat"}
      </Button>
    </form>
  );
}
