import { useState } from "react";
import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { useTranslation } from "react-i18next";
import {
  BlockStack,
  Button,
  ButtonGroup,
  Card,
  Modal,
  Page,
  Text,
} from "@shopify/polaris";
import { requireAdminShop } from "~/lib/requireAdminShop.server";
import { getOptionalTtiDb } from "~/lib/cloudflareBindings.server";
import { createShipmentsRepository } from "~/lib/d1/shipments.server";

type Shipment = {
  id: string;
  si: string;
  products: string[];
  bill?: string;
  stage: number;
  transport: string;
  date: string | null;
};

const MOCK_SHIPMENTS: Shipment[] = [
  {
    id: "example-1",
    si: "SI-2026-001",
    products: ["Matcha Powder 100 kg", "Green Tea 300 kg"],
    bill: "OOLU987654321",
    stage: 1,
    transport: "Ocean",
    date: "2026-08-18",
  },
  {
    id: "example-2",
    si: "SI-2026",
    products: [],
    stage: -1,
    transport: "",
    date: null,
  },
];

// TrackTo stores both status keys and legacy translated labels.
const stages = [
  [
    "siIssued",
    "SI Issued",
    "SI発行済",
    "scheduleConfirmed",
    "Shipping Schedule Confirmed",
    "船積スケジュール確定",
  ],
  ["shipping", "Shipping", "船積中"],
  ["customsClearance", "Import Customs Clearance", "輸入通関中"],
  [
    "warehouseArrival",
    "Warehouse Arrival",
    "倉庫着",
    "productSync",
    "Product Sync",
    "商品同期",
    "synced",
    "Synced",
    "同期済み",
  ],
];

export async function loader({ request }: LoaderFunctionArgs) {
  const today = new Date().toISOString().slice(0, 10);
  if (new URL(request.url).searchParams.get("demo") === "1") {
    return { shipments: MOCK_SHIPMENTS, demo: true, today };
  }

  const auth = await requireAdminShop(request);
  if (!auth.ok) throw new Response("Unauthorized", { status: auth.status });
  const db = getOptionalTtiDb();
  if (!db) throw new Response("Shipment storage unavailable", { status: 503 });
  const rows = await createShipmentsRepository(db).listByShop(auth.shop);
  const shipments = rows
    .filter((row) => !row.is_archived)
    .map((row): Shipment => {
      const stage = stages.findIndex((labels) => labels.includes(row.status));
      return {
        id: row.id,
        si: row.si_number,
        stage,
        date: stage === 3 ? row.arrival_date : row.eta,
        transport: row.transport_type?.trim() || "",
        products: row.items.flatMap(({ name, product_code, quantity }) => {
          const label = name || product_code;
          return label ? [`${label} ${quantity ?? ""}`.trim()] : [];
        }),
      };
    });
  return { shipments, demo: false, today };
}

function ShipmentCard({
  shipment,
  ja,
  today,
}: {
  shipment: Shipment;
  ja: boolean;
  today: string;
}) {
  const { si, products, bill, stage, transport, date } = shipment;
  const labels = ja
    ? ["仕入先", "輸送中", "通関", "倉庫"]
    : ["Supplier", "Transit", "Customs", "Warehouse"];
  const arrived = stage === 3;
  const day = date?.slice(0, 10);
  const valid = day && Number.isFinite(Date.parse(day));
  const dateLabel = valid
    ? new Intl.DateTimeFormat(ja ? "ja-JP" : "en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      }).format(new Date(day))
    : arrived
      ? ja
        ? "倉庫到着済み"
        : "Arrived at warehouse"
      : ja
        ? "入荷日未確定"
        : "Arrival date pending";
  const days = valid ? (Date.parse(day) - Date.parse(today)) / 86400000 : null;
  const vehicle = /air|航空/i.test(transport)
    ? "✈️"
    : /sea|ocean|ship|船|海上/i.test(transport)
      ? "🚢"
      : "";

  return (
    <Card>
      <article className="moku-card">
        <div>
          <Text as="h2" variant="headingLg">
            {si}
          </Text>
          <div className="moku-products">
            {products.map((product, index) => (
              <div key={index}>{product}</div>
            ))}
            {!products.length && (
              <small>{ja ? "商品詳細未定" : "Product details pending"}</small>
            )}
          </div>
          {bill && <small>B/L {bill}</small>}
        </div>
        <div className="moku-progress">
          <ol>
            {labels.map((label, index) => (
              <li
                key={label}
                aria-current={stage === index ? "step" : undefined}
                className={index <= stage ? "reached" : ""}
              >
                <span aria-hidden="true">{index < stage && "✓"}</span>
                {index === stage && vehicle && (
                  <b role="img" aria-label={transport}>
                    {vehicle}
                  </b>
                )}
                {label}
              </li>
            ))}
          </ol>
          {!vehicle && (
            <small>
              {transport || (ja ? "輸送手段未定" : "Transport mode pending")}
            </small>
          )}
        </div>
        <div className="moku-eta">
          {(!arrived || valid) && (
            <small>
              {arrived
                ? ja
                  ? "倉庫到着"
                  : "Warehouse arrival"
                : ja
                  ? "ETA（倉庫着予定）"
                  : "Warehouse ETA"}
            </small>
          )}
          <strong>{dateLabel}</strong>
          {!arrived && days !== null && (
            <div>
              {days < 0
                ? ja
                  ? "予定日超過"
                  : "Past due"
                : days === 0
                  ? ja
                    ? "本日到着予定"
                    : "Expected today"
                  : ja
                    ? `あと${days}日`
                    : `${days} day${days === 1 ? "" : "s"}`}
            </div>
          )}
          <small>{ja ? "現在ステージ" : "Current Stage"}</small>
          <div>
            {labels[stage] ?? (ja ? "ステータス未定" : "Status pending")}
          </div>
        </div>
      </article>
    </Card>
  );
}

export default function Mokumoku() {
  const { shipments, demo, today } = useLoaderData<typeof loader>();
  const { i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const ja = i18n.language.startsWith("ja");
  const settings = ja ? "設定" : "Settings";
  const disconnected = ja ? "未接続" : "Not connected";
  return (
    <Page
      title={ja ? "入荷予定" : "Incoming Inventory"}
      primaryAction={
        <ButtonGroup>
          <ButtonGroup variant="segmented">
            <Button pressed={ja} onClick={() => void i18n.changeLanguage("ja")}>
              日本語
            </Button>
            <Button
              pressed={!ja}
              onClick={() => void i18n.changeLanguage("en")}
            >
              English
            </Button>
          </ButtonGroup>
          <Button accessibilityLabel={settings} onClick={() => setOpen(true)}>
            ⚙️
          </Button>
        </ButtonGroup>
      }
    >
      <style>{styles}</style>
      <BlockStack gap="300">
        {demo && <p>{ja ? "サンプルデータ" : "Sample data"}</p>}
        {!shipments.length && (
          <Card>{ja ? "入荷予定はありません" : "No incoming shipments"}</Card>
        )}
        {shipments.map((shipment) => (
          <ShipmentCard
            key={shipment.id}
            shipment={shipment}
            ja={ja}
            today={today}
          />
        ))}
      </BlockStack>
      <Modal open={open} onClose={() => setOpen(false)} title={settings}>
        <Modal.Section>
          <BlockStack gap="300">
            <p>
              {ja
                ? "表示例です。接続状態は確認していません。"
                : "Preview only. Connection statuses are placeholders."}
            </p>
            <Text as="h3" variant="headingMd">
              Notion
            </Text>
            <p>
              {ja ? "接続" : "Connection"}: {disconnected}
            </p>
            <p>Events DB: {disconnected}</p>
            <p>Shipments DB: {disconnected}</p>
          </BlockStack>
        </Modal.Section>
        <Modal.Section>
          <BlockStack gap="300">
            <Text as="h3" variant="headingMd">
              Slack
            </Text>
            <p>
              {ja ? "接続" : "Connection"}: {disconnected}
            </p>
          </BlockStack>
        </Modal.Section>
      </Modal>
    </Page>
  );
}

const styles = `
.moku-card {
  display: grid; grid-template-columns: 1fr 2fr 1fr; align-items: center;
  min-height: 152px; gap: 20px; padding: 4px; overflow-wrap: anywhere;
}
.moku-card small { display: block; font-size: 12px; color: #616161; }
.moku-products { margin: 10px 0 6px; font-size: 14px; line-height: 22px; }
.moku-progress { text-align: center; }
.moku-progress ol { display: flex; list-style: none; padding: 0; margin: 0; }
.moku-progress li { width: 25%; position: relative; font-size: 12px; color: #707070; }
.moku-progress li + li::before {
  content: ""; position: absolute; width: 100%; left: -50%; top: 8px;
  border-top: 2px dashed #bbc3ce;
}
.moku-progress li.reached { color: #00733b; font-weight: 600; }
.moku-progress li.reached::before { border-top: 3px solid currentColor; }
.moku-progress span {
  display: block; position: relative; z-index: 1; margin: 0 auto 10px;
  width: 18px; height: 18px; border: 2px solid #bbc3ce; border-radius: 50%;
  background: white; line-height: 14px;
}
.moku-progress .reached span { border-color: #00733b; background: #00733b; color: white; }
.moku-progress [aria-current] span { background: white; box-shadow: 0 0 0 5px #dcece3; }
.moku-progress b { position: absolute; top: -15px; left: calc(50% + 16px); font-size: 20px; }
.moku-progress small { margin-top: 12px; }
.moku-eta { display: grid; gap: 10px; font-weight: 600; }
.moku-eta strong { font-size: 24px; line-height: 1.16; }
.moku-eta div { color: #00733b; }
.moku-eta small:not(:first-child) { margin-top: 6px; font-weight: 400; }
@media (max-width: 760px) {
  .moku-card { grid-template-columns: 1fr 1fr; }
  .moku-progress { grid-column: 1 / -1; grid-row: 2; padding-top: 12px; }
  .moku-progress li { font-size: 11px; }
}
`;
