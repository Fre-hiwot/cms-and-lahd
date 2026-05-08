"use client";

import { useRef, useState, useEffect } from "react";
import JoditEditor from "jodit-react";

export default function Editor({ value, onChange }) {
  const editor = useRef(null);

  const [content, setContent] = useState(value || "");

  useEffect(() => {
    setContent(value || "");
  }, [value]);

  const config = {
    readonly: false,
    height: 300,
    uploader: false,
  };

  return (
    <div style={{ background: "#fff", padding: "10px" }}>
      <JoditEditor
        ref={editor}
        value={content}
        config={config}
        onBlur={(newContent) => {
          setContent(newContent);
          onChange(newContent);
        }}
      />
    </div>
  );
}