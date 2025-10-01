import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import axios from "axios";

// Reuse your GlassCard if you have one; otherwise use a simple wrapper:
function GlassCard({ className = "", children }) {
  return (
    <div className={`rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur shadow-[0_8px_28px_rgba(0,0,0,0.35)] ${className}`}>
      {children}
    </div>
  );
}

export default function Inspect() {
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [resultImg, setResultImg] = useState(null); // base64 image
  const [detections, setDetections] = useState([]);

  const onDrop = useCallback(async (acceptedFiles) => {
    if (!acceptedFiles?.length) return;
    const file = acceptedFiles[0];

    // show local preview
    setPreviewUrl(URL.createObjectURL(file));
    setIsUploading(true);
    setDetections([]);
    setResultImg(null);

    try {
      const form = new FormData();
      form.append("file", file);
      const { data } = await axios.post("http://127.0.0.1:9000/api/predict_image", form, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setDetections(data.detections || []);
      setResultImg(`data:image/jpeg;base64,${data.image}`);
    } catch (err) {
      console.error(err);
      alert("Upload failed. Check server logs.");
    } finally {
      setIsUploading(false);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "image/*": [".png", ".jpg", ".jpeg", ".bmp", ".webp"] },
    multiple: false,
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-slate-100">Image Inspect</h1>

      {/* Upload zone */}
      <GlassCard className="p-6">
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition
          ${isDragActive ? "border-cyan-400 bg-cyan-400/10" : "border-white/10 hover:border-white/20"}`}
        >
          <input {...getInputProps()} />
          <p className="text-slate-300">
            Drag & drop an image here, or <span className="text-cyan-400 underline">click to browse</span>
          </p>
          <p className="text-xs text-slate-400 mt-1">PNG, JPG, JPEG, BMP, WEBP</p>
        </div>

        {/* Local preview before upload finishes */}
        {previewUrl && !resultImg && (
          <div className="mt-6">
            <p className="text-sm text-slate-400 mb-2">Preview:</p>
            <img src={previewUrl} alt="preview" className="max-h-64 rounded-lg border border-white/10" />
          </div>
        )}

        {/* Annotated result */}
        {resultImg && (
          <div className="mt-6">
            <p className="text-sm text-slate-400 mb-2">Annotated result:</p>
            <img src={resultImg} alt="result" className="max-h-[520px] rounded-lg border border-white/10" />
          </div>
        )}

        {isUploading && (
          <div className="mt-6 text-slate-300 text-sm">Running inspection…</div>
        )}
      </GlassCard>

      {/* Detected defects table */}
      <GlassCard className="p-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-slate-100">Detected Defects</h2>
          <span className="text-xs text-slate-400">
            {detections.length ? `${detections.length} found` : "No defects detected yet"}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-slate-400">
              <tr>
                <th className="text-left py-2 pr-4">Label</th>
                <th className="text-left py-2 pr-4">Confidence</th>
                <th className="text-left py-2 pr-4">Box [x1,y1,x2,y2]</th>
              </tr>
            </thead>
            <tbody className="text-slate-200">
              {detections.map((d, i) => (
                <tr key={i} className="border-t border-white/5">
                  <td className="py-2 pr-4">
                    <span className="px-2 py-1 rounded bg-white/5">{d.label}</span>
                  </td>
                  <td className="py-2 pr-4">{(d.confidence * 100).toFixed(1)}%</td>
                  <td className="py-2 pr-4 font-mono text-xs">{JSON.stringify(d.box)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </div>
  );
}
