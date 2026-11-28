# Calculadora de Importação (bônus digital)

Página independente, no mesmo padrão da `/calculadora-shopee/` da Central de Links.

## Como colocar na Central de Links (davidseller.com.br)

1. Copie a pasta `calculadora-importacao/` para a raiz do site (ao lado de `calculadora-shopee/`).
2. Em `links/assets/js/config.js`, dentro de `forms: [ ... ]`, adicione este bloco
   (logo depois do bloco `resgatar-calculadora`):

```js
    {
      key: "resgatar-calculadora-importacao",
      enabled: true,
      position: "after-offer",
      style: "rescue",
      mode: "link",
      url: "/calculadora-importacao/",

      badge: "Presente para você",
      title: "Calculadora de Importação",
      description: "Descubra o custo real da sua importação, com **Imposto de Importação, ICMS e IOF**, e quanto sai cada unidade. Grátis, sem cadastro.",
      screenLabel: "CUSTO",
      screenValue: 48,
      submit: "USAR A CALCULADORA",
      submitNote: "Grátis, sem precisar comprar"
    }
```

## Onde mudar as regras

Tudo fica no topo de `calc.js`: bloco `REGRAS` (alíquotas, limite de US$ 50, desconto de US$ 20, IOF)
e bloco `ESTADOS` (ICMS de cada estado).
