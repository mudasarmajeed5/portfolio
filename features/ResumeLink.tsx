import { Download } from "lucide-react";

export default function ResumeLink() {
  return (
    <a
      className="resume-link"
      download="Mudassar_Majeed_Resume.pdf"
      href="/Mudassar_Majeed_Resume-2.pdf"
    >
      <Download size={17} /> Download résumé
    </a>
  );
}
