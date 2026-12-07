import {
  autocompleteInput,
  checkTag,
  expectFormWasSubmitted,
  input,
  interceptResourceSubmitRequest,
  nextPageOrSubmit,
  openContributeMenu,
  selectAddress,
  selectEntryType,
  selectResource
} from 'utils/crowdsourcing.ts';
import { createNoisyPng, dropFile, FIVE_MB } from 'utils/imageCompression.ts';
import { GUIDELINES_TEXTAREA } from 'utils/selectors.ts';

const UPLOADED_IMAGE_KEY = 'compressed-image.jpeg';

describe('image compression', () => {
  beforeEach(() => {
    cy.visit('/');
    openContributeMenu();
    interceptResourceSubmitRequest();

    cy.intercept(
      { method: 'GET', hostname: 'phlask.me', pathname: '/submit-image' },
      {
        statusCode: 200,
        body: {
          putURL: 'https://s3.test/compressed-image',
          getURL: UPLOADED_IMAGE_KEY,
          errorMessage: null
        }
      }
    ).as('submitImageRequest');

    cy.intercept(
      { method: 'PUT', url: 'https://s3.test/compressed-image' },
      { statusCode: 200, body: '' }
    ).as('uploadImageRequest');
  });

  it('should compress an image over 5 MB before uploading it', () => {
    selectResource('WATER');

    input('name', 'Cypress Test Name');
    selectAddress();

    input('description', 'Cypress Test Description');
    selectEntryType();

    autocompleteInput('water.dispenser_type', 'Sink');

    nextPageOrSubmit();

    cy.window().then(async win => {
      const file = await createNoisyPng(win);
      expect(file.size, 'test image size').to.be.greaterThan(FIVE_MB);
      dropFile(win, file);
    });

    cy.wait('@submitImageRequest', { timeout: 30000 })
      .its('request.url')
      .should('include', 'type=image/jpeg');

    cy.wait('@uploadImageRequest', { timeout: 30000 }).then(({ request }) => {
      expect(request.headers['content-type']).to.equal('image/jpeg');
      expect(
        Number(request.headers['content-length']),
        'uploaded image size'
      ).to.be.lessThan(FIVE_MB);
    });

    checkTag();
    cy.get(GUIDELINES_TEXTAREA).type('Cypress Test');

    nextPageOrSubmit();

    cy.wait('@resourceSubmitRequest')
      .its('request.body')
      .then(body => {
        expect(body.images).to.deep.equal([UPLOADED_IMAGE_KEY]);
      });

    expectFormWasSubmitted();
  });
});
