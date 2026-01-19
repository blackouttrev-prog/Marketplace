import React, { useEffect, useState } from 'react';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { ClipboardCheckIcon, ClipboardIcon, LinkIcon } from './icons/Icons';

interface ListingResultProps {
  markdownContent: string;
  groundingChunks: any[];
}

const CopyButton: React.FC<{ textToCopy: string }> = ({ textToCopy }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button onClick={handleCopy} className="absolute top-3 right-3 p-2 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 rounded-md transition-colors">
      {copied ? <ClipboardCheckIcon className="w-5 h-5 text-green-500" /> : <ClipboardIcon className="w-5 h-5" />}
    </button>
  );
};

interface WebLink {
  uri: string;
  title?: string;
}

interface SectionData {
    markdown: string;
    html: string;
}

export const ListingResult: React.FC<ListingResultProps> = ({ markdownContent, groundingChunks }) => {
  const [sections, setSections] = useState<Record<string, SectionData>>({});

  useEffect(() => {
    const processMarkdown = async () => {
      // Split the markdown content by H2 headers (##)
      const rawSections = markdownContent.split(/\n(?=##\s)/).filter(s => s.trim() !== '');
      
      const newSections: Record<string, SectionData> = {};

      for (const sec of rawSections) {
        const match = sec.match(/##\s+(.*)/);
        if (match) {
          const title = match[1].trim();
          const markdown = sec.substring(match[0].length).trim();
          
          const rawHtml = await marked.parse(markdown);
          const sanitizedHtml = DOMPurify.sanitize(rawHtml as string);

          newSections[title] = { markdown, html: sanitizedHtml };
        }
      }
      
      setSections(newSections);
    };

    if (markdownContent) {
      processMarkdown();
    } else {
      setSections({});
    }

  }, [markdownContent]);

  const uniqueGroundingLinks = Array.from(new Map<string, WebLink>(
    groundingChunks
      .map(chunk => chunk.web)
      .filter((web): web is WebLink => !!web?.uri)
      .map(item => [item.uri, item])
  ).values());

  return (
    <div className="space-y-6">
      {/* FIX: Use Object.keys to iterate over sections. This provides better type inference for the 'data' object compared to Object.entries, which can incorrectly infer the type as 'unknown' in some TypeScript configurations. */}
      {Object.keys(sections).map((title) => {
        const data = sections[title];
        return (
          <div key={title} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 relative">
            <CopyButton textToCopy={`${title}\n\n${data.markdown}`} />
            <h3 className="text-xl font-bold text-slate-800 mb-4">{title}</h3>
            <div
              className="prose prose-slate max-w-none prose-headings:font-semibold prose-headings:text-slate-700 prose-li:marker:text-indigo-500"
              dangerouslySetInnerHTML={{ __html: data.html }}
            />
          </div>
        );
      })}
      {uniqueGroundingLinks.length > 0 && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
           <h3 className="text-xl font-bold text-slate-800 mb-4">Sources</h3>
           <ul className="space-y-2">
            {uniqueGroundingLinks.map((link, index) => (
              <li key={index} className="flex items-start">
                <LinkIcon className="w-4 h-4 text-slate-400 mt-1 mr-2 flex-shrink-0" />
                <a 
                  href={link.uri} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="text-indigo-600 hover:underline text-sm truncate"
                  title={link.uri}
                >
                  {link.title || link.uri}
                </a>
              </li>
            ))}
           </ul>
        </div>
      )}
    </div>
  );
};
