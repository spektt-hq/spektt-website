import { Fragment, type ReactNode } from 'react'
import DocToC from '@/components/doc-toc'

// One renderer for the short legal documents (Privacy Policy, Terms): a title, the dates, an intro,
// a table of contents, then numbered sections of paragraphs, bullet lists and tables. The text lives
// in messages/legal/{doc}-{locale}.json, generated from the app repo's site-content blueprints, so a
// wording change never touches this file. `**bold**` in any string renders bold.

export type LegalBlock = { p: string } | { ul: string[] } | { table: { head: string[]; rows: string[][] } }

export type LegalDocData = {
  pageTitle: string
  effectiveDate: string
  lastUpdated: string
  tocTitle: string
  intro: string[]
  sections: { title: string; blocks: LegalBlock[] }[]
}

/** "**Axlume** is …" → <strong>Axlume</strong> is … */
function rich(text: string): ReactNode {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={i} className='text-white font-medium'>
        {part.slice(2, -2)}
      </strong>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  )
}

function Block({ block }: { block: LegalBlock }) {
  if ('p' in block) return <p className='privacy-policy-text mt-3'>{rich(block.p)}</p>
  if ('ul' in block)
    return (
      <ul className='list-disc ps-5 mt-3 space-y-1.5'>
        {block.ul.map((item, i) => (
          <li key={i} className='privacy-policy-text'>
            {rich(item)}
          </li>
        ))}
      </ul>
    )
  return (
    <div className='mt-4 overflow-x-auto'>
      <table className='w-full text-sm border-collapse'>
        <thead>
          <tr className='border-b border-white/10'>
            {block.table.head.map((h, i) => (
              <th key={i} className='privacy-policy-header text-start py-2 pe-4'>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className='divide-y divide-white/10'>
          {block.table.rows.map((row, r) => (
            <tr key={r}>
              {row.map((cell, c) => (
                <td key={c} className='privacy-policy-text py-2 pe-4 align-top'>
                  {rich(cell)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function LegalDoc({ d }: { d: LegalDocData }) {
  const toc = d.sections.map((s, i) => ({ id: `section-${i + 1}`, label: s.title }))
  return (
    <div className='min-h-screen bg-warmBlue pt-20 pb-16'>
      <div className='container max-w-4xl mx-auto px-4'>
        <h1 className='text-white font-bold text-3xl md:text-4xl mt-8 mb-2'>{d.pageTitle}</h1>
        <p className='privacy-policy-text mt-2'>{d.effectiveDate}</p>
        <p className='privacy-policy-text mt-1'>{d.lastUpdated}</p>
        {d.intro.map((p, i) => (
          <p key={i} className='privacy-policy-text mt-6'>
            {rich(p)}
          </p>
        ))}

        <DocToC items={toc} tocTitle={d.tocTitle} />

        <div className='space-y-10'>
          {d.sections.map((s, i) => (
            <section key={i} id={`section-${i + 1}`}>
              <h2 className='privacy-policy-header text-2xl'>{s.title}</h2>
              {s.blocks.map((b, j) => (
                <Block key={j} block={b} />
              ))}
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}
