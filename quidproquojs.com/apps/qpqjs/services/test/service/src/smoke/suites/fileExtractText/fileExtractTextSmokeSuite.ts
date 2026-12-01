import { SmokeSuite } from '../../harness/types/SmokeSuite';
import { askRunFileExtractTextPdfTest } from './logic/askRunFileExtractTextPdfTest';
import { askRunFileExtractTextPlainTest } from './logic/askRunFileExtractTextPlainTest';

/** Reading a file's text page by page, from a PDF and from a text file, on the probe drive. No config: the drive belongs to the harness. */
export const fileExtractTextSmokeSuite: SmokeSuite = {
  tests: [
    { name: 'fileExtractTextPdf', askRun: askRunFileExtractTextPdfTest },
    { name: 'fileExtractTextPlain', askRun: askRunFileExtractTextPlainTest },
  ],
};
