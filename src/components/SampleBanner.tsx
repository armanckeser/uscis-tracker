import { appUrl } from "../lib/mode";

/** Shown over the made-up household, so nobody mistakes it for their own cases. */
export function SampleBanner() {
  return (
    <p className="callout sample-banner">
      <span>
        <strong>Sample household.</strong> Alex and Sam are made up. Your own tracker is untouched.
      </span>
      <a className="text-button" href={appUrl()}>
        Leave the sample
      </a>
    </p>
  );
}
