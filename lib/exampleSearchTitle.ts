import { buildNanoH1 } from './templateDisplayName';

type TitleInput = {
  slug: string;
  id: string;
  authored?: string;
  label?: string;
  category: string;
  fallback: string;
  params: Record<string, unknown>;
};

const languages = new Map([
  ['en-zh', 'Chinese'], ['en-ko', 'Korean'], ['en-ja', 'Japanese'],
  ['en-fr', 'French'], ['en-es', 'Spanish'],
]);

function subjectText(value: unknown): string {
  if (typeof value !== 'string') return '';
  const text = value.replace(/\s+/g, ' ').trim();
  if (!text || /^(?:undefined|null|none|n\/a|en[-_]\w+|https?:\/\/.*)$/i.test(text)) return '';
  return text[0].toUpperCase() + text.slice(1);
}

// Older contrast examples have no English label or parameters. Their curated
// filenames encode the two types and the scene. Never expose arbitrary IDs.
function contrastScene(id: string) {
  const match = id.match(/^template-mbti-(contrast|spring-festival)-+([a-z -]+?)(?:\.jpg)?$/i);
  if (!match) return '';
  const scene = match[2].replace(/-/g, ' ').replace(/^love /, '');
  return subjectText(scene) + (match[1] === 'spring-festival' ? ' (Spring Festival)' : '');
}

export function englishExampleTitle(input: TitleInput): string {
  const { slug, id, authored, label, category, fallback, params } = input;
  const clean = (s: string) => buildNanoH1(s, '')
    .replace(/\s*[—–-]\s*Nano Banana Prompt Generator$/i, '')
    .replace(/\s*\|\s*Curify AI\b.*$/i, '')
    .replace(/\s+(?:-|with) Curify AI$/i, '').trim();
  if (authored?.trim()) return clean(authored);

  const pair = typeof params.language_pair === 'string' ? params.language_pair : '';
  const language = languages.get(pair);
  const topic = subjectText(params.topic_name) || subjectText(params.scene_type);
  if (language && topic) return `${topic} — English–${language} Vocabulary`;

  if (slug === 'sports-battle') {
    const left = subjectText(params.player_left);
    const right = subjectText(params.player_right);
    if (left && right) {
      const team = ' National Football Team';
      return left.endsWith(team) && right.endsWith(team)
        ? `${left.slice(0, -team.length)} vs ${right.slice(0, -team.length)} — National Football Teams`
        : `${left} vs ${right}`;
    }
  }

  const character = subjectText(params.character_name);
  const destination = subjectText(params.destination);
  const subject = (/[a-z]/i.test(character) ? character : '')
    || (slug === 'travel' ? destination : '')
    || subjectText(params.mbti_type).toUpperCase()
    || subjectText(label)
    || character
    || (slug === 'mbti-contrast' ? contrastScene(id) : '')
    || [params.topic, params.scene, params.destination, params.concept, params.star_movie_group,
        params.core_selling_point, params.flashcard_custom_info, params.cartoon_ip_theme]
        .map(subjectText).find(Boolean);
  if (!subject) return clean(fallback);

  // Some asset labels are whole captions. Prefer a complete short clause.
  const cleanSubject = clean(subject);
  const name = cleanSubject.split(/\s+—\s+|[;。]/)[0].trim();
  const detail = subject.length > 75 && name.length >= 5 ? name : cleanSubject;
  const kind = clean(category).replace(/\s+Category$/i, '');
  if (!kind || detail.length + kind.length > 62 ||
      detail.toLowerCase().includes(kind.toLowerCase()) ||
      (/\bMBTI\b/i.test(detail) && /\bMBTI\b/i.test(kind))) return detail;
  return `${detail} — ${kind}`;
}
