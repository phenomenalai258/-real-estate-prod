import { test, expect } from "@playwright/test";
test("Página inicial e pesquisa adaptam-se ao ecrã", async ({page}) => {
  test.setTimeout(90000);
  await page.route("**/properties?**", route => route.fulfill({json:[{
    id:8, name:"Apartamento T3 na Sommerschield", location:{city:"Maputo",address:"Sommerschield"},
    salePrice:null,pricePerMonth:45000,photoUrls:["/landing-call-to-action.jpg"],
    propertyType:"Apartment",beds:3,baths:2,squareFeet:1500,
  }]}));
  for (const width of [1440,1024,768,390,320]) {
    await page.setViewportSize({width,height:900});
    await page.goto("/");
    await expect(page.locator(".sc-card").first()).toBeVisible();
    await expect.poll(() => page.locator(".sc-hero img").evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({path:"test-results/home-"+width+".jpg"});
    await page.getByRole("button",{name:"Pesquisar",exact:true}).click();
    await expect(page.locator(".sc-card").first()).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({path:"test-results/search-"+width+".jpg"});
    await page.getByRole("button",{name:"Todos os filtros"}).click();
    await expect(page.getByRole("button",{name:"Fechar filtros"})).toBeVisible();
  }
});
