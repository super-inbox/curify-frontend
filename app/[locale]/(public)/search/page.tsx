import {buildSearchResults} from '@/lib/searchResults.server';
export {generateMetadata} from '@/lib/searchResults.server';
export default async function SearchPage(props: Parameters<typeof buildSearchResults>[0]) {
  return buildSearchResults(props, {phase: 'initial'});
}
