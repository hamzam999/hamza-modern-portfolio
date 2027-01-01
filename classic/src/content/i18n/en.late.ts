// English strings used only by the lazily loaded cookie banner and language hint; the chunk that needs them registers them
// (en.register.late.ts), so the home page bundle does not carry them.
export const enLate = {
  late: {
    consent: {
      title: 'Cookies and analytics',
      text: 'This site uses cookies for anonymous analytics, which help me understand how it is used and improve it. Nothing is set unless you accept.',
      reject: 'Reject',
      accept: 'Accept',
    },
    hint: {
      text: 'Read this in {name}',
      dismiss: 'Dismiss language suggestion',
    },
  },
};
