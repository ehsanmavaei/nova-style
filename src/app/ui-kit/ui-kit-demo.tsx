"use client";

import { useState } from "react";
import { t } from "@/lib/i18n";
import {
  Alert,
  Badge,
  Breadcrumb,
  Button,
  Checkbox,
  Drawer,
  EmptyState,
  IconButton,
  Input,
  Modal,
  Pagination,
  Price,
  QuantityInput,
  Radio,
  Select,
  Skeleton,
  Switch,
  Table,
  TBody,
  Td,
  Th,
  THead,
  Tr,
  Tabs,
  Textarea,
  useToast,
} from "@/components/ui";

export function UiKitDemo() {
  const toast = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [qty, setQty] = useState(1);
  const [page, setPage] = useState(1);

  return (
    <div className="space-y-10">
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-gray-900">{t("uiKit.sections.base")}</h2>
        <div className="flex flex-wrap gap-2">
          <Button type="button">{t("uiKit.actions.primary")}</Button>
          <Button type="button" variant="secondary">
            {t("uiKit.actions.secondary")}
          </Button>
          <IconButton aria-label={t("uiKit.actions.icon")}>⋯</IconButton>
        </div>
        <Alert variant="info">{t("uiKit.sample.alert")}</Alert>
        <div className="flex flex-wrap gap-2">
          <Badge variant="neutral">{t("uiKit.badges.neutral")}</Badge>
          <Badge variant="primary">{t("uiKit.badges.primary")}</Badge>
          <Badge variant="success">{t("uiKit.badges.success")}</Badge>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-gray-900">{t("uiKit.sections.forms")}</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <Input placeholder={t("uiKit.forms.placeholders.input")} />
          <Textarea placeholder={t("uiKit.forms.placeholders.textarea")} />
          <Select defaultValue="a">
            <option value="a">{t("uiKit.forms.select.a")}</option>
            <option value="b">{t("uiKit.forms.select.b")}</option>
          </Select>
        </div>
        <Checkbox defaultChecked>{t("uiKit.forms.agree")}</Checkbox>
        <Radio name="demo" defaultChecked>
          {t("uiKit.forms.radio1")}
        </Radio>
        <Radio name="demo">{t("uiKit.forms.radio2")}</Radio>
        <Switch defaultChecked label={t("uiKit.forms.notifications")} />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-gray-900">{t("uiKit.sections.data")}</h2>
        <Breadcrumb
          items={[
            { label: t("uiKit.breadcrumb.home"), href: "/" },
            { label: t("uiKit.breadcrumb.current") },
          ]}
        />
        <Table>
          <THead>
            <Tr>
              <Th>{t("uiKit.table.col1")}</Th>
              <Th>{t("uiKit.table.col2")}</Th>
            </Tr>
          </THead>
          <TBody>
            <Tr>
              <Td>{t("uiKit.table.row1a")}</Td>
              <Td>
                <Price amount={1250000} suffix={t("home.toman")} />
              </Td>
            </Tr>
          </TBody>
        </Table>
        <Skeleton className="h-12 w-full" />
        <Pagination
          page={page}
          totalPages={5}
          onChange={setPage}
          labels={{ prev: t("uiKit.pagination.prev"), next: t("uiKit.pagination.next") }}
        />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-gray-900">{t("uiKit.sections.overlays")}</h2>
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={() => setModalOpen(true)}>
            {t("uiKit.overlays.openModal")}
          </Button>
          <Button type="button" variant="secondary" onClick={() => setDrawerOpen(true)}>
            {t("uiKit.overlays.openDrawer")}
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => toast.show(t("uiKit.overlays.toastSample"), "success")}
          >
            {t("uiKit.overlays.toast")}
          </Button>
        </div>
        <Modal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          title={t("uiKit.overlays.modalTitle")}
          closeLabel={t("ui.close")}
        >
          <p className="text-sm text-gray-600">{t("uiKit.overlays.modalBody")}</p>
        </Modal>
        <Drawer
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          title={t("uiKit.overlays.drawerTitle")}
          closeLabel={t("ui.close")}
        >
          <p className="text-sm text-gray-600">{t("uiKit.overlays.drawerBody")}</p>
        </Drawer>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-gray-900">{t("uiKit.sections.tabsQuantity")}</h2>
        <Tabs
          tabs={[
            { id: "1", label: t("uiKit.tabs.one"), content: <p className="text-sm">{t("uiKit.tabs.content1")}</p> },
            { id: "2", label: t("uiKit.tabs.two"), content: <p className="text-sm">{t("uiKit.tabs.content2")}</p> },
          ]}
        />
        <QuantityInput
          value={qty}
          onChange={setQty}
          minusLabel={t("uiKit.quantity.minus")}
          plusLabel={t("uiKit.quantity.plus")}
        />
      </section>

      <section>
        <EmptyState
          title={t("uiKit.empty.title")}
          description={t("uiKit.empty.description")}
          action={
            <Button type="button" variant="secondary">
              {t("uiKit.empty.action")}
            </Button>
          }
        />
      </section>
    </div>
  );
}
