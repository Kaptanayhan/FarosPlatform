using DevExpress.ExpressApp.DC;
using DevExpress.ExpressApp.Utils;
using DevExpress.Persistent.Base;
using DevExpress.Persistent.Validation;
using DevExpress.Xpo;
using FarosCORE;
using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Linq;
using System.Text.Json.Serialization;

namespace FarosCore
{
    [DefaultClassOptions]
    [NavigationItem("Ayarlar")]
    [XafDisplayName("Document Sequence (Numaratörler)")]
    [DefaultProperty(nameof(SequenceName))]
    [RuleCriteria("Sequence_UniqueType", DefaultContexts.Save,
        "Not [<DocumentSequence>][TargetType = ^.TargetType and Oid != ^.Oid]",
        CustomMessageTemplate = "Bu tablo için zaten bir numaratör tanımı var! Lütfen mevcut kaydı düzenleyiniz.",
        ResultType = ValidationResultType.Error)]
    public class DocumentSequence : CoreEntity
    {
        public DocumentSequence(Session session) : base(session) { }

        // ==========================================
        // 1. TANIM & HEDEF TABLO SEÇİMİ
        // ==========================================
        private string _sequenceName;
        [XafDisplayName("Numaratör Tanım Adı (Örn: Fatura Numaratörü)")]
        [RuleRequiredField]
        public string SequenceName
        {
            get => _sequenceName;
            set => SetPropertyValue(nameof(SequenceName), ref _sequenceName, value);
        }

        private Type _targetType;
        [Indexed(Unique = true)]
        [Browsable(false), ValueConverter(typeof(TypeToStringConverter))]
        [JsonIgnore] // Web API JSON serileştirmesinde Type hatasını önler
        public Type TargetType
        {
            get => _targetType;
            set => SetPropertyValue(nameof(TargetType), ref _targetType, value);
        }

        // React / Web API üzerinden string olarak Tip Adı alıp verebilmek için güvenli köprü:
        [NonPersistent]
        public string TargetTypeFullName
        {
            get => TargetType?.FullName;
            set
            {
                if (!string.IsNullOrEmpty(value))
                {
                    var foundType = AppDomain.CurrentDomain.GetAssemblies()
                        .SelectMany(a => a.GetTypes())
                        .FirstOrDefault(t => t.FullName == value || t.Name == value);
                    if (foundType != null) TargetType = foundType;
                }
            }
        }

        // ==========================================
        // 2. NUMARANIN YAZILACAĞI KOLON
        // ==========================================
        private string _targetProperty;
        public string TargetProperty
        {
            get => _targetProperty;
            set => SetPropertyValue(nameof(TargetProperty), ref _targetProperty, value);
        }

        // ==========================================
        // 3. SAYAÇ & FORMAT AYARLARI
        // ==========================================
        private int _currentNumber;
        [XafDisplayName("Sıradaki Numara")]
        public int CurrentNumber
        {
            get => _currentNumber;
            set => SetPropertyValue(nameof(CurrentNumber), ref _currentNumber, value);
        }

        private bool _includeYear;
        [XafDisplayName("Yıl Dahil Edilsin mi?")]
        public bool IncludeYear
        {
            get => _includeYear;
            set => SetPropertyValue(nameof(IncludeYear), ref _includeYear, value);
        }

        private string _prefixTemplate;
        [XafDisplayName("Sabit Önek (Örn: DOC/SHP)")]
        public string PrefixTemplate
        {
            get => _prefixTemplate;
            set => SetPropertyValue(nameof(PrefixTemplate), ref _prefixTemplate, value);
        }

        private string _suffixTemplate;
        [XafDisplayName("Sabit Sonek")]
        public string SuffixTemplate
        {
            get => _suffixTemplate;
            set => SetPropertyValue(nameof(SuffixTemplate), ref _suffixTemplate, value);
        }

        private bool _wrapSuffixInParentheses;
        [XafDisplayName("Sonek Parantez İçinde Olsun mu? (DRAFT)")]
        public bool WrapSuffixInParentheses
        {
            get => _wrapSuffixInParentheses;
            set => SetPropertyValue(nameof(WrapSuffixInParentheses), ref _wrapSuffixInParentheses, value);
        }

        // ==========================================
        // 4. DİNAMİK ÖNEK & SONEK KOLONLARI
        // ==========================================
        private string _dynamicPrefixField;
        public string DynamicPrefixField
        {
            get => _dynamicPrefixField;
            set => SetPropertyValue(nameof(DynamicPrefixField), ref _dynamicPrefixField, value);
        }

        private string _dynamicSuffixField;
        public string DynamicSuffixField
        {
            get => _dynamicSuffixField;
            set => SetPropertyValue(nameof(DynamicSuffixField), ref _dynamicSuffixField, value);
        }

        private SecurityHashLength _securityHashLength;
        [XafDisplayName("Güvenlik Kodu Uzunluğu")]
        public SecurityHashLength SecurityHashLength
        {
            get => _securityHashLength;
            set => SetPropertyValue(nameof(SecurityHashLength), ref _securityHashLength, value);
        }

        public override void AfterConstruction()
        {
            base.AfterConstruction();
            CurrentNumber = 1;
            IncludeYear = true;
            WrapSuffixInParentheses = true;
        }
    }
}