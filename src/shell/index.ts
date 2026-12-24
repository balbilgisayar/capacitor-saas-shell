/** Launch page: go to the panel if online, otherwise show the offline screen. */
import { startShell } from './shell.ts';

void startShell({ autoOpen: true });
