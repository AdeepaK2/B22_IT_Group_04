// Area: SHARED (all modules). The confirmation modal the Admin App shows before deletes and
// deactivations (Ui.confirm in /ui/common/js/ui.js). Locators live here once; no assertions.

class ConfirmDialog {
  private readonly dialogLocator = '[data-testid="confirm-dialog"]';
  private readonly messageText = '[data-testid="confirm-dialog"] [data-testid="confirm-message"]';
  private readonly confirmButton = '[data-testid="confirm-dialog"] [data-testid="confirm-ok"]';
  private readonly cancelButtonLocator = '[data-testid="confirm-dialog"] [data-testid="confirm-cancel"]';

  message(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.messageText);
  }

  okButton(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.confirmButton);
  }

  cancelButton(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.cancelButtonLocator);
  }

  /**
   * Runs the action that opens the dialog, then waits for Bootstrap's "shown.bs.modal" event.
   * While the modal is still fading in, Bootstrap ignores hide(), so clicking a button too early
   * would be lost; a person can never click that fast, so we wait for the same moment they would.
   */
  openWith(openAction: () => void): void {
    let shown: Promise<void> = Promise.resolve();
    cy.document({ log: false }).then((doc) => {
      shown = new Promise((resolve) => {
        doc.addEventListener("shown.bs.modal", () => resolve(), { once: true });
      });
    });
    openAction();
    cy.then(() => cy.wrap(shown, { log: false }));
  }

  /** Accepts the prompt; call after openWith() so the dialog is fully open. */
  confirm(): void {
    cy.get(this.confirmButton).click();
  }

  /** Dismisses the prompt with Cancel; call after openWith(). Added by 224065F (Sales). */
  cancel(): void {
    cy.get(this.cancelButtonLocator).click();
  }

  /** Matches only an open dialog; it yields nothing while the dialog is closed or not yet created. */
  openDialog(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(`${this.dialogLocator}:visible`);
  }

  /** The modal itself, e.g. to check it has closed. Added by 224065F (Sales). */
  dialog(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.dialogLocator);
  }
}

export const confirmDialog = new ConfirmDialog();
