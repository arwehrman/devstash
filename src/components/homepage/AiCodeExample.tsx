interface TokenProps {
  children: React.ReactNode;
}

function Keyword({ children }: TokenProps) {
  return <span className="text-violet-400">{children}</span>;
}

function Fn({ children }: TokenProps) {
  return <span className="text-blue-400">{children}</span>;
}

// A highlighted snippet. Written out by hand, so the public page doesn't load Monaco.
export function AiCodeExample() {
  return (
    <pre
      tabIndex={0}
      aria-label="Code example"
      className="overflow-x-auto px-5 py-4.5 font-mono text-[0.8125rem] leading-[1.75]"
    >
      <code>
        <Keyword>export function</Keyword> <Fn>useDebounce</Fn>
        {"<T>(value: T, delay = "}
        <span className="text-orange-400">300</span>
        {") {\n  "}
        <Keyword>const</Keyword>
        {" [debounced, setDebounced] = "}
        <Fn>useState</Fn>
        {"(value);\n\n  "}
        <Fn>useEffect</Fn>
        {"(() => {\n    "}
        <Keyword>const</Keyword>
        {" id = "}
        <Fn>setTimeout</Fn>
        {"(\n      () => "}
        <Fn>setDebounced</Fn>
        {"(value),\n      delay,\n    );\n    "}
        <Keyword>return</Keyword>
        {" () => "}
        <Fn>clearTimeout</Fn>
        {"(id);\n  }, [value, delay]);\n\n  "}
        <Keyword>return</Keyword>
        {" debounced;\n}"}
      </code>
    </pre>
  );
}
