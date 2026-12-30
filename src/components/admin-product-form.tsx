"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
  type ReactNode,
  type SubmitEvent,
} from "react";
import { createProduct, updateProduct } from "@/lib/admin-product-actions";
import type { AdminProduct } from "@/lib/admin-products";
import type { Photo } from "@/lib/product";
import {
  formatPriceInput,
  homeSectionLabels,
  normalizePhotoUrl,
  viewFields,
} from "@/lib/product-input";
import { fieldClass } from "./field-class";

const areaClass =
  "mt-2 w-full rounded-control border border-line-strong px-4 py-3 text-base md:text-body";

type ProductFormProps = {
  /** Leave out to create one. */
  product?: Omit<AdminProduct, "isActive">;
  categories: { id: number; name: string }[];
  /** Where a new product goes unless changed. */
  nextSortOrder?: number;
};

type Result = Awaited<ReturnType<typeof updateProduct>>;

/** Creates or edits a product. Never add stock: a save would undo sales. */
export function ProductForm(props: ProductFormProps) {
  // The page stays in memory after creating a product, so start afresh.
  const [version, setVersion] = useState(0);
  return (
    <Fields
      key={version}
      {...props}
      onCreated={() => setVersion((current) => current + 1)}
    />
  );
}

/*
 * The inputs are uncontrolled and submitted from onSubmit. React would reset
 * them after a form action, losing what was typed when something is wrong.
 */
function Fields({
  product,
  categories,
  nextSortOrder,
  onCreated,
}: ProductFormProps & { onCreated: () => void }) {
  const router = useRouter();
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const addView = useRef<HTMLButtonElement>(null);
  const [result, setResult] = useState<Result>();
  const [pending, startTransition] = useTransition();
  const [views, setViews] = useState<{ key: string; photo?: Photo }[]>(
    () => product?.views.map((photo, i) => ({ key: `${i}`, photo })) ?? [],
  );
  const nextKey = useRef(views.length);
  const errors = result?.errors ?? {};

  // Pages are hidden rather than unmounted on navigation, which runs this
  // cleanup, so an old message is not there on return.
  useEffect(() => () => setResult(undefined), []);

  useEffect(() => {
    if (!result?.errors) return;
    form.current?.querySelector<HTMLElement>("[aria-invalid]")?.focus();
  }, [result]);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    setResult(undefined);
    startTransition(async () => {
      let next: Result;
      try {
        next = product
          ? await updateProduct(product.id, data)
          : await createProduct(data);
      } catch {
        next = { error: "The product couldn’t be saved. Please try again." };
      }
      startTransition(() => {
        if (!product && next.id) {
          onCreated();
          router.push(`/admin/products/${next.id}`);
        } else {
          setResult(next);
        }
      });
    });
  }

  function handleInput() {
    // It no longer matches what is in the form.
    if (result?.id) setResult(undefined);
  }

  function field(name: string) {
    return { id: `${id}-${name}`, name, error: errors[name] };
  }

  function removeView(key: string) {
    setViews(views.filter((view) => view.key !== key));
    handleInput();
    addView.current?.focus();
  }

  return (
    // POST keeps the fields out of the URL if this submits before hydration.
    <form
      ref={form}
      method="post"
      noValidate
      onSubmit={handleSubmit}
      onInput={handleInput}
      className="grid gap-6"
    >
      <Field {...field("name")} label="Name">
        {(props) => (
          <input
            {...props}
            defaultValue={product?.name}
            required
            autoComplete="off"
            className={fieldClass}
          />
        )}
      </Field>
      {!product && (
        <Field
          {...field("slug")}
          label="Address"
          hint="The last part of the product’s link. Leave it empty to make it from the name. It can’t be changed later."
        >
          {(props) => (
            <input
              {...props}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              className={fieldClass}
            />
          )}
        </Field>
      )}
      <Field
        {...field("detail")}
        label="Short detail"
        hint="Color and material, shown under the name."
      >
        {(props) => (
          <input
            {...props}
            defaultValue={product?.detail}
            required
            autoComplete="off"
            className={fieldClass}
          />
        )}
      </Field>
      <Field {...field("categoryId")} label="Category">
        {(props) => (
          <select
            {...props}
            defaultValue={product?.categoryId ?? ""}
            required
            className={fieldClass}
          >
            {!product && <option value="">Choose a category</option>}
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field {...field("price")} label="Price in euros" hint="VAT included.">
        {(props) => (
          <input
            {...props}
            defaultValue={product && formatPriceInput(product.priceCents)}
            required
            inputMode="decimal"
            autoComplete="off"
            className={fieldClass}
          />
        )}
      </Field>
      <Field {...field("description")} label="Description">
        {(props) => (
          <textarea
            {...props}
            defaultValue={product?.description}
            required
            rows={4}
            className={areaClass}
          />
        )}
      </Field>
      <Field {...field("features")} label="Features" hint="One per line.">
        {(props) => (
          <textarea
            {...props}
            defaultValue={product?.features.join("\n")}
            rows={4}
            className={areaClass}
          />
        )}
      </Field>

      <fieldset className="grid gap-6 border-t pt-6">
        <legend className="float-left text-heading">Main photo</legend>
        <p className="text-caption text-muted">
          Only Unsplash photos. On the photo’s page, right-click the image and
          copy its address.
        </p>
        <PhotoFields
          photo={product?.photo}
          src={field("photoSrc")}
          alt={field("photoAlt")}
        />
      </fieldset>

      <fieldset className="grid gap-6 border-t pt-6">
        <legend className="float-left text-heading">Additional views</legend>
        {views.map(({ key, photo }, i) => {
          const names = viewFields(key);
          return (
            <div
              key={key}
              role="group"
              aria-label={`View ${i + 1}`}
              className="grid gap-4 border-b pb-6"
            >
              <input type="hidden" name="view" value={key} />
              <PhotoFields
                photo={photo}
                src={field(names.src)}
                alt={field(names.alt)}
                focusOnAdd={!photo}
              />
              <button
                type="button"
                onClick={() => removeView(key)}
                aria-label={`Remove view ${i + 1}`}
                className="link min-h-11 cursor-pointer justify-self-start text-caption"
              >
                Remove
              </button>
            </div>
          );
        })}
        <button
          ref={addView}
          type="button"
          onClick={() => {
            const key = String(nextKey.current++);
            setViews([...views, { key }]);
          }}
          className="btn btn-secondary justify-self-start"
        >
          Add a view
        </button>
      </fieldset>

      <fieldset className="grid gap-6 border-t pt-6">
        <legend className="float-left text-heading">In the store</legend>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-caption">
          <input
            type="checkbox"
            name="isNew"
            defaultChecked={product?.isNew}
            className="size-5 accent-ink"
          />
          Mark as new
        </label>
        <Field {...field("homeSection")} label="Homepage row">
          {(props) => (
            <select
              {...props}
              defaultValue={product?.homeSection ?? ""}
              className={fieldClass}
            >
              <option value="">Not on the homepage</option>
              {Object.entries(homeSectionLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field
          {...field("sortOrder")}
          label="Position"
          hint="Lower numbers come first on the homepage and in collections."
        >
          {(props) => (
            <input
              {...props}
              defaultValue={product?.sortOrder ?? nextSortOrder}
              required
              inputMode="numeric"
              autoComplete="off"
              className={fieldClass}
            />
          )}
        </Field>
        {!product && (
          <Field
            {...field("status")}
            label="Status"
            hint="New products have no stock, so an active one shows as sold out until you add some."
          >
            {(props) => (
              <select {...props} defaultValue="active" className={fieldClass}>
                <option value="active">Active</option>
                <option value="archived">Archived</option>
              </select>
            )}
          </Field>
        )}
      </fieldset>

      <div>
        {(result?.errors || result?.error) && (
          <p role="alert" className="mb-4 text-danger">
            {result.error ?? "Nothing was saved. Please check the marked fields."}
          </p>
        )}
        {/* aria-disabled, because disabled would drop keyboard focus. */}
        <button
          type="submit"
          aria-disabled={pending}
          className="btn btn-primary w-full"
        >
          {product ? "Save changes" : "Create product"}
        </button>
        <p role="status" className="mt-3">
          {result?.id && "Saved."}
        </p>
      </div>
    </form>
  );
}

type FieldInfo = { id: string; name: string; error?: string };

/** A labeled field, linked to its hint and error. */
function Field({
  id,
  name,
  error,
  label,
  hint,
  children,
}: FieldInfo & {
  label: string;
  hint?: string;
  children: (props: {
    id: string;
    name: string;
    "aria-invalid": true | undefined;
    "aria-describedby": string | undefined;
  }) => ReactNode;
}) {
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`];

  return (
    <div>
      <label htmlFor={id} className="text-caption">
        {label}
      </label>
      {children({
        id,
        name,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": describedBy.filter(Boolean).join(" ") || undefined,
      })}
      {error && (
        <p id={`${id}-error`} className="mt-2 text-caption text-danger">
          {error}
        </p>
      )}
      {hint && (
        <p id={`${id}-hint`} className="mt-2 text-caption text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

function PhotoFields({
  photo,
  src,
  alt,
  focusOnAdd,
}: {
  photo?: Photo;
  src: FieldInfo;
  alt: FieldInfo;
  focusOnAdd?: boolean;
}) {
  const [typed, setTyped] = useState(photo?.src ?? "");
  // The address is only checked for its form, so show whether it works.
  const preview = normalizePhotoUrl(typed);

  return (
    <div className="flex gap-4">
      <div className="media-frame aspect-product w-20 shrink-0 self-start md:w-24">
        {preview && (
          <Image key={preview} src={preview} alt="" fill sizes="6rem" />
        )}
      </div>
      <div className="grid min-w-0 flex-1 gap-4">
        <Field {...src} label="Image address">
          {(props) => (
            <input
              {...props}
              type="url"
              defaultValue={photo?.src}
              onChange={(event) => setTyped(event.target.value)}
              required
              autoFocus={focusOnAdd}
              autoComplete="off"
              className={fieldClass}
            />
          )}
        </Field>
        <Field
          {...alt}
          label="Description of the photo"
          hint="For people who can’t see it."
        >
          {(props) => (
            <input
              {...props}
              defaultValue={photo?.alt}
              required
              autoComplete="off"
              className={fieldClass}
            />
          )}
        </Field>
      </div>
    </div>
  );
}
