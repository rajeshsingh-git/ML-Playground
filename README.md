# The AI Gym · ML Playground

Open **index.html** directly in Chrome, Edge or Firefox. No package install, API key, account or network is required for the default dashboard. Run `python -m http.server 8080 --bind 127.0.0.1` in this folder for a local web preview. For deployment copy only index.html, style.css, house.svg, models.js, engine.js, app.js, labs.js and data.js into a static directory. Preserve their relative paths and serve the directory with a trailing slash.

## Try it

* Change floor area, switch between LightGBM, XGBoost and an EBM, and compare the price interval. Switch to loan approval for a logistic classifier. The four-feature SHAP calculation enumerates every subset against 16 reference homes or four sample borrowing profiles. The baseline is the mean reference prediction. Classification shifts are percentage points.
* Replay XGBoost from one to 100 trees and compare errors on 800 held-out homes. The split conformal interval uses the finite-sample quantile of 800 absolute calibration residuals for a fixed model. Coverage relies on exchangeable new examples and is marginal. It does not guarantee coverage for a selected house or adaptive model choice.
* The EBM view adds individual feature functions to its intercept. The CatBoost view uses an offline grid of model predictions for four fictional car brands, 13 ages and 33 mileage levels.
* The index forecast uses a 30-point trend, user-defined drift and a one-time shock. Its illustrative band uses historical rolling errors at each horizon on the synthetic series. It is not a calibrated guarantee for shocks.
* Explore seven monthly frames of 96 neighborhoods. A shared UMAP and K-means fit keep the map and group labels aligned. Three neighbors are ranked by Euclidean distance in the original five-dimensional normalized space.
* The simulated stream uses scaled median absolute deviation over 24 previous samples. Inject a spike and adjust sensitivity. Review sentiment uses a small English lexicon, simple negation and frequent words, with 2,500 synthetic examples or pasted text.
* CSV mode handles mixed data locally. Use a header row, up to 2 MB, 60 columns and 10,000 records. Choose the target and task. Five distance-weighted nearest neighbors estimate the first missing target or hold out the last row if all targets are present. Edit the other fields to explore a new case. Up to ten missing rows are previewed separately. Remove IDs and columns derived from the target. Numeric categories may need manual task selection.

All built-in data is synthetic and designed for education. No market feeds, underwriting decisions, health diagnoses or financial advice. Saved settings stay in local browser storage. File contents, review text and sensor streams are excluded from saved experiments.

## Optional local foundation model

For a separate CPU comparison install [TabICL](https://github.com/soda-inria/tabicl) v2 in a clean compatible Python environment using `python -m pip install "tabicl>=2,<3" pandas`. Run `python training/tabicl_local.py` and open **http://127.0.0.1:8742/#csv**. Click Compare with TabICLv2 to send only the current table and query to the local process. The first call downloads pretrained weights. This optional mode is slower, supports up to 2,000 training rows and 40 columns, and requires more RAM. Keep this single-user helper on loopback. The static build uses the browser predictor independently.

## Reproduce and test

Run `node test.cjs` to compare browser predictions against Python reference outputs and check SHAP additivity, intervals and CSV handling. To test navigation, replay, file input and mobile sizing, install Python Playwright and Chrome, then run `python training/check_ui.py`. This creates preview.png and mobile.png one folder above the project.

Model generation is optional. In a separate Python environment install `python -m pip install -r training/requirements.txt` and run `python training/build.py` to refresh models.js. This replaces all synthetic artifacts. The checked-in build used Python 3.14 on Windows. Random seeds are fixed, but small rounding and layout variations are possible across systems.
