import { test, expect } from "@playwright/test";

for (const mode of ["rent", "sale"] as const) {
  test("Pesquisa em Maputo · " + mode, async ({page}) => {
    await page.setViewportSize({width: 390, height: 844});
    // The API has its own PostGIS suite. Simulate both result sets to verify the UI's request and price.
    await page.route("**/properties?**", route => {
      const search = new URL(route.request().url()).searchParams;
      const sale = search.get("offer") === "sale";
      const listing = {
        id: 7, name: sale ? "Casa à venda" : "Casa para arrendar", location: {city:"Maputo",address:"Sommerschield"},
        salePrice: sale ? 2500000 : null, pricePerMonth: sale ? null : 18000, photoUrls: [],
        propertyType: "Apartment", beds: 2, baths: 1, squareFeet: 900, averageRating:null, numberOfReviews:0,
      };
      return route.fulfill({json: search.get("location") === "Maputo" ? [listing] : []});
    });
    await page.goto("/landing");
    await page.getByRole("combobox", {name:"Modalidade"}).selectOption(mode);
    await page.getByRole("button", {name:"Pesquisar"}).click();
    await expect(page).toHaveURL(new RegExp("/search\\?offer="+mode+"&location=Maputo"));
    await expect(page.getByRole("combobox", {name:"Modalidade"})).toHaveValue(mode);
    await expect(page.getByRole("link", {name: mode === "sale" ? "Casa à venda" : "Casa para arrendar"}).first()).toBeVisible();
    await expect(page.getByText(mode === "sale" ? /MT · Venda/ : /MT \/ mês/).first()).toBeVisible();
    await page.getByPlaceholder("Cidade ou bairro").fill("Polana");
    await page.getByRole("button", {name:"Pesquisar localização"}).click();
    await expect(page).toHaveURL(/location=Polana/);
    await page.reload();
    await expect(page.getByRole("combobox", {name:"Modalidade"})).toHaveValue(mode);
    await expect(page.getByText("Nenhum imóvel corresponde a esta pesquisa.")).toBeVisible();
  });
}
