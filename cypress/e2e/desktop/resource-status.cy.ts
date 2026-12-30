describe('Map resource status', () => {
  it('requests only operational resources', () => {
    cy.intercept('GET', '**/rest/v1/resources?*', {
      statusCode: 200,
      body: []
    }).as('resources');

    cy.visit('/');
    cy.wait('@resources').its('request.query.status').should('equal', 'eq.OPERATIONAL');
  });
});
