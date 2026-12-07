import { useEffect, useState } from 'react';
import { RecordForm } from '@/components/record-form';
import { api } from '@/services/api';
import { assetFields, prepareAsset } from '@/utils/assets';

export function AssetRecordForm({ initialValues = null, ...props }) {
  const [categories, setCategories] = useState([]);
  const [categoryError, setCategoryError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    api.listAssetCategories(controller.signal).then(
      (options) => { if (!controller.signal.aborted) setCategories(options); },
      (error) => { if (!controller.signal.aborted) setCategoryError(error); },
    );

    return () => controller.abort();
  }, [attempt]);

  function retryCategories() {
    setCategoryError(null);
    setAttempt((current) => current + 1);
  }

  const existingCategory = initialValues?.category;
  const legacyCategory = existingCategory && categories.length > 0 && !categories.includes(existingCategory);
  const fields = assetFields.map((field) => field.key === 'category'
    ? {
      ...field,
      options: categories,
      help: legacyCategory ? `Choose a supported category to replace ${existingCategory}.` : undefined,
    }
    : field);

  function validate(form) {
    const { asset, errors } = prepareAsset(form);

    if (asset.category && !categories.includes(asset.category)) {
      errors.category = 'Choose a category from the list.';
    }

    return { values: asset, errors };
  }

  return (
    <div>
      {!categories.length && (
        <div className="mb-4 text-sm text-muted-foreground">
          {categoryError ? (
            <p role="alert">
              Could not load asset categories.{' '}
              <button type="button" className="font-semibold underline" onClick={retryCategories}>Try again</button>
            </p>
          ) : <p role="status">Loading asset categories...</p>}
        </div>
      )}

      <RecordForm
        {...props}
        noun="Asset"
        fields={fields}
        initialValues={initialValues}
        disabled={categories.length === 0}
        validate={validate}
        getName={(asset) => asset.name}
        conflictField="serial_number"
      />
    </div>
  );
}
