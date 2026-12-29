import { Fragment } from "react";

/** A heading whose words can rise one by one. Assistive tech reads the unsplit text; the split copy is
 *  decorative. Without JS or motion the split words simply sit there in their final place.
 *  Use a non-breaking space ( ) to keep two words on one line. */
export function Split({ text, className }: { text: string; className?: string }) {
  return (
    <>
      <span className="sr-only">{text} </span>
      <span className={`lp-words${className ? ` ${className}` : ""}`} aria-hidden="true">
        {text.split(" ").map((w, i) => (
          <Fragment key={i}>
            <span className="w"><span className="wi">{w}</span></span>{" "}
          </Fragment>
        ))}
      </span>
    </>
  );
}
