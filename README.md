<a id="readme-top"></a>

<!-- PROJECT SHIELDS -->
[![Status][status-shield]][roadmap-url]
[![Power BI][powerbi-shield]][powerbi-url]
[![React][react-shield]][react-url]
[![DuckDB][duckdb-shield]][duckdb-url]

<!-- PROJECT LOGO -->
<br />
<div align="center">
  <img src=".portfolio/images/hero.webp" alt="Benefits Transactions Analytics" width="720">

  <h3 align="center">Benefits Transactions Analytics</h3>

  <p align="center">
    Analytics on 5.7M synthetic Brazilian benefit-card transactions — approvals,
    declines, spending, wallets and fraud — delivered as a Power BI report and
    an interactive web dashboard.
    <br />
    <br />
    Web dashboard (coming soon)
    &middot;
    Power BI download (coming soon)
    &middot;
    <a href="https://github.com/Nic-Soares/corporate-benefits-transactions">Dataset</a>
  </p>
</div>

<!-- TABLE OF CONTENTS -->
<details>
  <summary>Table of Contents</summary>
  <ol>
    <li>
      <a href="#about-the-project">About The Project</a>
      <ul>
        <li><a href="#background">Background</a></li>
        <li><a href="#how-it-works">How It Works</a></li>
        <li><a href="#built-with">Built With</a></li>
      </ul>
    </li>
    <li>
      <a href="#getting-started">Getting Started</a>
      <ul>
        <li><a href="#prerequisites">Prerequisites</a></li>
        <li><a href="#installation">Installation</a></li>
      </ul>
    </li>
    <li><a href="#usage">Usage</a></li>
    <li><a href="#project-structure">Project Structure</a></li>
    <li><a href="#roadmap">Roadmap</a></li>
    <li><a href="#license">License</a></li>
    <li><a href="#contact">Contact</a></li>
    <li><a href="#acknowledgments">Acknowledgments</a></li>
  </ol>
</details>

<!-- ABOUT THE PROJECT -->
## About The Project

<!-- Screenshot: .portfolio/images/overview.webp (to be added) -->

Benefits Transactions Analytics answers the questions a benefit-card issuer
asks about its transactions: how much is spent and approved, why purchases
are declined, where and when the benefit is used, how long each month's
credit lasts, and how much of it is fraud.

The same analysis is delivered in two ways:

* **Web dashboard** — runs in the browser, no installation, for anyone who
  wants to explore it.
* **Power BI report** — a `.pbix` file to download and open in Power BI
  Desktop.

Both read the same data and share the same visual theme, so they show the
same numbers with the same look.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

### Background

This project revisits a transactions dashboard I designed and built while
working at Pluxee Brazil, which unified several earlier dashboards into a
single report.

This version keeps only the idea. It is rebuilt from scratch on a synthetic
dataset I created, with no company code, data or internal assets. Because
the data is complete and consistent, it leaves out the operational
workarounds the original needed and focuses on analysis.

This is a personal project, not affiliated with or endorsed by Pluxee.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

### How It Works

```text
corporate-benefits-transactions          benefits-transactions-analytics
  (generates the dataset)

  release vX.Y.Z ── Parquet ──────────►  data/
                                           │
                             ┌─────────────┴─────────────┐
                             ▼                           ▼
                       Power BI (PBIP)            DuckDB SQL (analytics/)
                             │                           │
                             ▼                           ▼
                      .pbix download             small aggregates
                                                         │
                                                         ▼
                                              web dashboard (reads them in
                                              the browser, filters in TS)
```

* The dataset comes from a pinned release of
  [corporate-benefits-transactions](https://github.com/Nic-Soares/corporate-benefits-transactions).
* The web dashboard has no backend: small Parquet aggregates are built ahead
  of time, read in the browser with hyparquet and filtered in TypeScript, so
  the page loads fast.
* Design tokens are the single source for both themes: the web (Material
  Design 3 CSS variables) and Power BI (`theme.json`).

<p align="right">(<a href="#readme-top">back to top</a>)</p>

### Built With

* [![Power BI][powerbi-shield]][powerbi-url] — report in PBIP format (TMDL + PBIR)
* [![DuckDB][duckdb-shield]][duckdb-url] — builds the aggregates from the dataset
* [![React][react-shield]][react-url] — web dashboard
* [![TypeScript][typescript-shield]][typescript-url]
* [![Vite][vite-shield]][vite-url]
* [material-design-react](https://github.com/Nic-Soares/material-design-react) — Material Design 3 components
* [hyparquet](https://github.com/hyparam/hyparquet) — reads Parquet in the browser
* [![Cloudflare][cloudflare-shield]][cloudflare-url] — hosting (Workers)

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<!-- GETTING STARTED -->
## Getting Started

### Prerequisites

* [Node.js](https://nodejs.org) — version in `.nvmrc`
* [DuckDB CLI](https://duckdb.org/docs/installation/)
* [GitHub CLI](https://cli.github.com) — to download the dataset
* [Power BI Desktop](https://powerbi.microsoft.com/desktop/) — Windows only,
  needed only to edit the report

On macOS:

```sh
brew install node duckdb gh
```

### Installation

1. Clone the repository
   ```sh
   git clone git@github.com:Nic-Soares/benefits-transactions-analytics.git
   cd benefits-transactions-analytics
   ```
2. Install the dependencies
   ```sh
   npm install
   ```
3. Download the dataset version pinned in `dataset.version`
   ```sh
   npm run data
   ```
4. Build the aggregates used by the web dashboard
   ```sh
   npm run aggregates
   ```

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<!-- USAGE EXAMPLES -->
## Usage

**Web dashboard (local)**

```sh
npm run dev
```

**Power BI report**

Open `powerbi/*.pbip` in Power BI Desktop and point the data path parameter
to the `data/` folder. To just view the report, download the `.pbix` from the
latest release instead.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<!-- PROJECT STRUCTURE -->
## Project Structure

```text
benefits-transactions-analytics/
├── .github/workflows/   # CI, web deploy and release (.pbix)
├── .portfolio/          # project card read by the portfolio site
├── analytics/           # DuckDB SQL: dataset → aggregates
├── data/                # dataset Parquet files (not versioned)
├── design/tokens/       # design tokens → web CSS variables and Power BI theme
├── docs/                # ADRs, runbooks, data contract, roadmap
├── powerbi/             # Power BI project (PBIP)
└── web/                 # web dashboard
    ├── public/data/     # aggregates loaded by the browser
    └── src/
```

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<!-- ROADMAP -->
## Roadmap

- [x] Project structure
- [ ] Repository setup
- [ ] Dataset access and data contract
- [ ] Aggregates and reference values
- [ ] Design tokens and themes (web + Power BI)
- [ ] Power BI report
- [ ] Web dashboard
- [ ] First release: web online and `.pbix` download

See the [full roadmap](docs/planning/ROADMAP.md) for epics and stories.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<!-- LICENSE -->
## License

Distributed under the MIT License. See [`LICENSE`](LICENSE). The dataset is distributed under its own license — see
[corporate-benefits-transactions](https://github.com/Nic-Soares/corporate-benefits-transactions).

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<!-- CONTACT -->
## Contact

Nicolas Santos — [GitHub](https://github.com/Nic-Soares)

Project link: [https://github.com/Nic-Soares/benefits-transactions-analytics](https://github.com/Nic-Soares/benefits-transactions-analytics)

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<!-- ACKNOWLEDGMENTS -->
## Acknowledgments

* [Best-README-Template](https://github.com/othneildrew/Best-README-Template)
* [Material Design](https://m3.material.io)
* [Img Shields](https://shields.io)

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<!-- MARKDOWN LINKS & IMAGES -->
[status-shield]: https://img.shields.io/badge/status-early%20development-orange?style=for-the-badge
[roadmap-url]: #roadmap
[powerbi-shield]: https://img.shields.io/badge/Power%20BI-F2C811?style=for-the-badge&logo=powerbi&logoColor=black
[powerbi-url]: https://powerbi.microsoft.com
[duckdb-shield]: https://img.shields.io/badge/DuckDB-FFF000?style=for-the-badge&logo=duckdb&logoColor=black
[duckdb-url]: https://duckdb.org
[react-shield]: https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB
[react-url]: https://react.dev
[typescript-shield]: https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white
[typescript-url]: https://www.typescriptlang.org
[vite-shield]: https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white
[vite-url]: https://vite.dev
[cloudflare-shield]: https://img.shields.io/badge/Cloudflare-F38020?style=for-the-badge&logo=cloudflare&logoColor=white
[cloudflare-url]: https://www.cloudflare.com
