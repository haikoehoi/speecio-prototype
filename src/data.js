// Mock data for the prototype. Everything lives in memory (+ localStorage).

export const uid = () => Math.random().toString(36).slice(2, 10)

export const CONTENT_TYPES = [
  'Only Transcription',
  'Case Study',
  'Linkedin Post',
  'Presentation',
  'Release Notes',
  'User Research',
  'Marketing Strategy',
  'Competitive Analysis',
  'Product Roadmap',
  'Customer Feedback',
]

export const PARAM_DEFS = [
  { key: 'size', label: 'Size', options: ['50–100', '150–250', '300–500', '500–800'], def: '150–250' },
  { key: 'tone', label: 'Tone', options: ['Conversational, Thought leadership', 'Formal', 'Friendly', 'Bold'], def: 'Conversational, Thought leadership' },
  { key: 'style', label: 'Style', options: ['Storytelling-led', 'Data-led', 'Opinion-led', 'How-to'], def: 'Storytelling-led' },
  { key: 'language', label: 'Language', options: ['Same as original', 'English', 'Spanish', 'German'], def: 'Same as original' },
  { key: 'visuals', label: 'Visuals density', options: ['None', 'Light', 'Balanced', 'Rich'], def: 'Balanced' },
  { key: 'narrator', label: 'Narrator', options: ['First-person (I)', 'First-person (We)', 'Third-person'], def: 'First-person (I)' },
  { key: 'reading', label: 'Reading level', options: ['Fast read', 'Standard', 'Expert'], def: 'Fast read' },
  { key: 'objective', label: 'Primary objective', options: ['Thought leadership', 'Lead generation', 'Brand awareness', 'Education'], def: 'Thought leadership' },
  { key: 'emotion', label: 'Emotional driver', options: ['Inspire', 'Reassure', 'Challenge', 'Excite'], def: 'Inspire' },
]

export const defaultParams = () =>
  Object.fromEntries(PARAM_DEFS.map((p) => [p.key, p.def]))

export const SAMPLE_BODY = `We just wrapped a team discussion on how we're approaching go-to-market at Speec.io.

It started as a tactical conversation — channels, positioning, distribution.
But very quickly it shifted into something else.
We realized that most of our best ideas weren't coming from docs or planned content.

They were happening live — inside conversations.
In product syncs.
In sales calls.
In messy strategy discussions where no one is trying to sound polished.
And yet, almost none of that ever makes it outside the room.
Not because it's not valuable.
But because the process of turning it into content is broken.
Someone has to:
– re-listen to the recording
– take notes
– structure the idea
– rewrite it into something "presentable"
– adjust tone for LinkedIn
By that point, the original idea is already diluted.
The sharpness is gone.
The voice is gone.
The energy is gone.

So we asked ourselves a simple question:
What if go-to-market didn't start with content creation —
but with capturing what already exists?
Because the reality is:
Your team is already producing high-quality thinking every day.
You're just not using it.

At Speec.io, we're building around that idea.
Instead of starting from a blank page,
you start from a real conversation.
→ A 30-min product sync becomes a structured release update
→ A sales call turns into a case study with real language
→ A founder discussion becomes a LinkedIn post that actually sounds like them

No rewriting from scratch.
No "content mode".
Just shaping what already happened into something shareable.

What's interesting is how this changes behavior.
People stop thinking:
"we need to create content"
And start thinking:
"we need to have better conversations"
Because those conversations are the content.

The bottleneck isn't ideas.
It's translation.
Curious how others think about this —
Do your best insights ever leave the meeting room?`

export const TRANSCRIPT = [
  { speaker: 'Speaker 1', t: '00:06', text: 'Hi! How are you?' },
  { speaker: 'Speaker 2', t: '00:12', text: "I'm fine." },
  { speaker: 'Speaker 1', t: '00:18', text: "So, for this research phase, we're planning to conduct qualitative interviews with around 8 to 10 participants." },
  { speaker: 'Speaker 2', t: '00:24', text: 'Right, and we want a mix of both new and experienced users to better understand different behavior patterns and negotiation approaches.' },
  { speaker: 'Speaker 2', t: '00:30', text: 'During the sessions, participants will talk about their previous negotiation experiences and also interact with the prototype.' },
  { speaker: 'Speaker 2', t: '00:42', text: 'The prototype interaction is especially important for observing real behavior instead of self-reported behavior.' },
  { speaker: 'Speaker 1', t: '00:55', text: 'Exactly. Success for us means users clearly understand offer submission and feel confident during negotiations.' },
  { speaker: 'Speaker 2', t: '01:08', text: 'And timely seller responses — feedback on offers is crucial for keeping engagement high.' },
  { speaker: 'Speaker 1', t: '01:21', text: "After the sessions we'll capture insights and pain points, then prioritize the most impactful improvements for next week." },
]

export const OVERVIEW = [
  ['Sample Size for Insights', 'Conduct qualitative research with 8 to 10 participants, including new and experienced users, to explore behavior patterns.'],
  ['User Interaction Sessions', 'Participants will share past negotiation experiences and engage with a prototype for behavior observations.'],
  ['Success Indicators', 'Users should understand offer submission, feel confident, and exhibit clarity during negotiations for feature success.'],
  ['User Expectations', 'Timely seller responses and feedback on offers are crucial for maintaining engagement and user confidence.'],
  ['Documentation and Next Steps', 'Capture insights and pain points post-research to inform design changes; prioritize impactful improvements next week.'],
]

const A = (title, date, duration, source, opts = {}) => ({
  id: uid(), title, date, duration, source, alarm: false, ...opts,
})

export function initialState() {
  const audios = [
    A('Product strategy brainstorm', '04.04.2026, 12:16', '1:35:44', 'upload', { alarm: true }),
    A("Dev's weekly synch", '01.04.2026, 11:24', '1:21:12', 'plugin', { alarm: true }),
    A('Monetization discussion', '20.03.2026, 14:03', '1:44:07', 'upload', { alarm: true }),
    A('UX design review', '15.03.2026, 09:45', '2:10:35', 'plugin'),
    A('Marketing campaign planning', '10.03.2026, 16:30', '1:15:20', 'speak'),
    A('Team retrospective meeting', '28.02.2026, 13:00', '1:30:00', 'upload'),
    A('Quarterly roadmap planning', '25.02.2026, 10:00', '2:05:15', 'link'),
  ]
  const C = (title, type, lm, cr, body = SAMPLE_BODY) => ({
    id: uid(), title, type, lastModified: lm, created: cr, status: 'ready',
    params: defaultParams(), body,
  })
  const projects = [
    {
      id: uid(), name: 'Speec.io product strategy', lastModified: '28.03.2026, 22:48', created: '21.02.26, 14:12',
      contents: [
        C('Speec.io Whitepaper', 'Whitepaper', '16.03.2026, 13:35', '04.03.2026, 17:04'),
        C('Speec.io Sprint planning', 'Sprint planning', '14.03.2026, 21:10', '01.03.2026, 20:41'),
        C('Speec.io Go to market', 'Linkedin Post', '12.03.2026, 11:02', '01.03.2026, 20:41'),
      ],
      audioIds: [audios[0].id, audios[2].id],
    },
    {
      id: uid(), name: 'Speec.io brand strategy', lastModified: '16.03.2026, 13:35', created: '04.03.2026, 17:04',
      contents: [
        C('Brand positioning memo', 'Case Study', '16.03.2026, 13:35', '04.03.2026, 17:04'),
        C('Voice & tone guide', 'Marketing Strategy', '15.03.2026, 10:20', '04.03.2026, 17:04'),
      ],
      audioIds: [audios[3].id, audios[1].id, audios[4].id, audios[5].id],
    },
    {
      id: uid(), name: 'Speec.io go to market strategy', lastModified: '14.03.2026, 21:10', created: '01.03.2026, 20:41',
      contents: [C('GTM channels breakdown', 'Presentation', '14.03.2026, 21:10', '01.03.2026, 20:41')],
      audioIds: [audios[6].id],
    },
    {
      id: uid(), name: 'Speec.io plan 2026', lastModified: '10.03.2026, 14:16', created: '09.03.2026, 15:22',
      contents: [
        C('2026 objectives', 'Product Roadmap', '10.03.2026, 14:16', '09.03.2026, 15:22'),
        C('Hiring plan draft', 'Release Notes', '10.03.2026, 12:00', '09.03.2026, 15:22'),
      ],
      audioIds: [audios[0].id, audios[5].id],
    },
  ]
  return {
    audios,
    projects,
    generations: [], // {id, projectId, contentId, title, type, progress, status: 'generating'|'waiting'}
    notifications: [
      { id: uid(), kind: 'info', title: 'Upgraded to Pro', text: 'Your plan has been successfully upgraded to Pro', time: '1 month ago' },
    ],
    integrations: { notion: false, linkedin: false, googledoc: false },
    pluginInstalled: false,
    brand: { name: '', website: '', terms: '', files: {} },
    profile: { name: 'David Bowie', plan: 'Free', email: 'speecuser@gmail.com', role: '', country: '' },
    unread: true,
  }
}

export const PLUGIN_MEETINGS = [
  { id: 'm1', title: 'Weekly product sync', date: 'Today, 11:00', duration: '48:12' },
  { id: 'm2', title: 'Customer discovery call — Alta Labs', date: 'Yesterday, 16:30', duration: '31:05' },
  { id: 'm3', title: 'Design crit: onboarding flow', date: '07.07.2026, 14:00', duration: '52:40' },
]
