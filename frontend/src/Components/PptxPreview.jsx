import { useEffect, useRef, useState } from "react";
import "@meshesha/pptxjs/style.css";

export default function PptxPreview({ blob }) {
  const container = useRef(null);
  const viewer = useRef(null);
  const [slide, setSlide] = useState(0);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    let instance;

    async function render() {
      try {
        const { PptxViewer } = await import("@meshesha/pptxjs");
        if (cancelled) return;
        instance = new PptxViewer(container.current, {
          mode: "slideshow",
          scale: "contain",
          slideshow: { nav: false, transition: "none" },
          skipHiddenSlides: true,
          externalMedia: false,
          mediaProcess: false,
          limits: { maxUncompressedSize: 128 * 1024 * 1024, maxEntries: 5000 },
        });
        viewer.current = instance;
        instance.on("slidechange", ({ index }) => {
          if (!cancelled) setSlide(index);
        });
        const presentation = await instance.load(blob);
        if (cancelled) return;
        if (!presentation.slides.length) throw new Error("No slides");
        setCount(presentation.slides.length);
        setSlide(instance.currentIndex);
      } catch {
        if (!cancelled) setError("Could not render this presentation. You can still download it.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    render();
    return () => {
      cancelled = true;
      viewer.current = null;
      instance?.destroy();
    };
  }, [blob]);

  function goTo(index) {
    if (!viewer.current || index < 0 || index >= count) return;
    viewer.current.goTo(index);
    setSlide(index);
  }

  return <div className="pptx-preview">
    {loading && <p role="status">Rendering slides…</p>}
    {error && <p role="alert">{error}</p>}
    <div
      ref={container}
      className="pptx-preview-stage"
      aria-hidden={loading || Boolean(error)}
      style={{ visibility: loading || error ? "hidden" : "visible" }}
    />
    {!loading && !error && count > 0 && <div className="pptx-preview-navigation">
      <button type="button" onClick={() => goTo(slide - 1)} disabled={slide === 0}>Previous</button>
      <span aria-live="polite">Slide {slide + 1} of {count}</span>
      <button type="button" onClick={() => goTo(slide + 1)} disabled={slide >= count - 1}>Next</button>
    </div>}
  </div>;
}
