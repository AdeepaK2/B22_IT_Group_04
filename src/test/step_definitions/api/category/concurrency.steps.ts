// Area: CAT – Category Management (owner: Adeepa, 224110P).
import { Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { categoryApi, CategoryResults } from "@api/category/categoryApi";
import { catalogApi } from "@api/catalog/catalogApi";
import { mediaType } from "@api/common/apiClient";
import { categoryIdAlias, plantIdAlias } from "@support/common/aliases";
import { ADMIN_TOKEN_ALIAS } from "@support/common/auth";
import { recordCreated } from "@support/common/createdRecords";
import { categoryPayload } from "@support/category/categoryData";

const PAIR = "categoryWrites";

function assertJsonContentTypes(pair: CategoryResults, label: string): void {
  pair.forEach((r, i) => assert.strictEqual(mediaType(r.contentType), "application/json", `${label} #${i + 1} Content-Type`));
}

function inStock(name: string, id: number, categoryId?: number) {
  const query = categoryId === undefined ? { search: name } : { search: name, categoryId };
  return catalogApi.list(query).then(({ status, body }) => {
    assert.strictEqual(status, 200, "guest catalog search");
    assert.isTrue(body.success, body.message);
    assert.isArray(body.data?.content, "catalog results");
    return body.data!.content.some((plant) => plant.id === id && plant.stockStatus === "IN_STOCK");
  });
}

Given("the guest can find {string} in stock under {string}", function (plant: string, parent: string) {
  inStock(plant, this[plantIdAlias(plant)], this[categoryIdAlias(parent)]).then((visible) => {
    assert.isTrue(visible, `${plant} under ${parent} before the moves`);
  });
});

When(
  "the admin moves {string} under {string} and {string} under {string} at the same time",
  function (middle: string, root: string, leaf: string, parent: string) {
    const token = this[ADMIN_TOKEN_ALIAS];
    const id = (name: string): number => this[categoryIdAlias(name)];
    const middleId = id(middle);
    const leafId = id(leaf);
    const rootId = id(root);
    assert.strictEqual(id(parent), middleId, "the two moves must share the middle category");
    categoryApi.getById(token, leafId).then(({ body }) => {
      const originId = body.data?.parentId;
      assert.isNumber(originId, "leaf's original parent");
      cy.wrap({ middleId, rootId, leafId, originId }, { log: false }).as("moves");
    });
    categoryPayload(middle, rootId).then((first) => {
      categoryPayload(leaf, middleId).then((second) => {
        categoryApi.writeTogether(token, { id: middleId, body: first }, { id: leafId, body: second }).as(PAIR);
      });
    });
  },
);

Then(
  "one move should return {int} and the other {int} while {string} stays visible under its main category",
  function (ok: number, rejected: number, plant: string) {
    const token = this[ADMIN_TOKEN_ALIAS];
    const { middleId, rootId, leafId, originId } = this.moves;
    const pair: CategoryResults = this[PAIR];
    const statuses = pair.map((r) => r.status);
    const middleMoved = statuses[0] === ok;
    const plantId = this[plantIdAlias(plant)];
    categoryApi.getById(token, middleId).then((middle) => {
      categoryApi.getById(token, leafId).then((leaf) => {
        assert.strictEqual(middle.status, 200, "read back middle");
        assert.strictEqual(leaf.status, 200, "read back leaf");
        const m = middle.body.data!;
        const l = leaf.body.data!;
        const main = l.parentId === m.id ? m.parentId ?? m.id : l.parentId;
        assert.isNumber(main, "main category for the saved leaf");
        inStock(plant, plantId, main!).then((filtered) => {
          inStock(plant, plantId).then((all) => {
            const hierarchy = [l.parentId === m.id && m.parentName, l.parentName, l.name].filter(Boolean).join(" > ");
            const detail = `BUG_CAT_003 | PUT ${statuses.join(" / ")} | ${hierarchy} | ` +
              `${plant} in stock: filtered=${filtered}, all=${all}`;
            assert.deepEqual([...statuses].sort((a, b) => a - b), [ok, rejected], detail);
            assertJsonContentTypes(pair, "PUT");
            assert.deepEqual(pair.map((r) => r.body.success), [middleMoved, !middleMoved], detail);
            assert.strictEqual(m.parentId, middleMoved ? rootId : null, detail);
            assert.strictEqual(l.parentId, middleMoved ? originId : middleId, detail);
            assert.isTrue(filtered && all, detail);
          });
        });
      });
    });
  },
);

When(
  "the admin sends two requests to create {string} under {string} at the same time",
  function (name: string, parent: string) {
    const parentId = this[categoryIdAlias(parent)];
    categoryPayload(name, parentId).then((body) => {
      cy.wrap(body, { log: false }).as("duplicate");
      categoryApi.writeTogether(this[ADMIN_TOKEN_ALIAS], { body }, { body }).as(PAIR).then((results) => {
        // Keep both generated IDs for cleanup even when the subsequent assertion fails.
        for (const result of results) {
          const created = result.body.data;
          if (result.status === 201 && created) {
            recordCreated("categories", created.id);
          }
        }
      });
    });
  },
);

Then(
  "one create should return {int} and the other {int} with only one matching sub-category saved",
  function (ok: number, rejected: number) {
    const { name, parentId } = this.duplicate;
    const pair: CategoryResults = this[PAIR];
    const statuses = pair.map((r) => r.status);
    categoryApi.list(this[ADMIN_TOKEN_ALIAS], { search: name, parentId }).then(({ status, body }) => {
      assert.strictEqual(status, 200, "read back matching categories");
      assert.isTrue(body.success, body.message);
      const rows = body.data!.content;
      const ids = rows.map((row) => row.id);
      const detail = `BUG_CAT_004 | POST ${statuses.join(" / ")} | ${name} under ${rows[0]?.parentName}: ` +
        `${body.data!.totalElements} saved, IDs ${ids.join(", ")}`;
      assert.deepEqual([...statuses].sort((a, b) => a - b), [ok, rejected], detail);
      assertJsonContentTypes(pair, "POST");
      assert.strictEqual(body.data!.totalElements, 1, detail);
      assert.lengthOf(rows, 1, detail);
      assert.strictEqual(rows[0].name, name, detail);
      assert.strictEqual(rows[0].parentId, parentId, detail);
      assert.strictEqual(rows[0].id, pair.find((r) => r.status === ok)?.body.data?.id, detail);
      assert.isFalse(pair.find((r) => r.status === rejected)?.body.success, detail);
    });
  },
);
